# coding:utf-8
__author__ = 'ly'

import gc
import io
import json
import os
import random
import sys
import threading
import time
import traceback
import uuid
from datetime import datetime
from subprocess import call

import cv2 as cv
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import tensorflow as tf
from hdfs import InsecureClient
from keras.layers import Conv2D, MaxPooling2D, Dense, Flatten
from keras.models import Sequential
# from tensorflow.keras.callbacks import Callback
from keras.optimizers import Adam
from keras.src.legacy.preprocessing.image import ImageDataGenerator
from keras.utils import to_categorical
from sklearn import metrics, preprocessing
from sklearn.metrics import accuracy_score, mean_squared_error, mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier, MLPRegressor
from sklearn.preprocessing import StandardScaler
from spyne import rpc, ServiceBase, Integer, Array, String, ByteArray, Float, Unicode

from py4j.protocol import Py4JJavaError
from pyspark import SparkConf, SparkContext
from pyspark.sql import SparkSession

# Spark
spark_home = r'C:\spark-300'
hadoop_home = r'C:\hadoop-273'
sys.path.insert(0, os.path.join(spark_home, 'python'))
os.environ['SPARK_HOME'] = spark_home
os.environ['HADOOP_HOME'] = hadoop_home
serverIP = '127.0.0.1'
serverHadoopPort = 9000
HadoopClientPort = 50070
def initialize_hdfs_client():
    """Initialize HDFS client"""
    global client
    try:
        client = InsecureClient(f"http://{serverIP}:{HadoopClientPort}", user='hdfs')
        # Test connection
        client.status("/")
        print("✓ HDFS client initialized successfully")
        return client
    except Exception as e:
        print(f"✗ HDFS client initialization failed: {e}")
        return None


# Initialize HDFS connection immediately after Spark initialization
print("Initialize HDFS ...")
client = initialize_hdfs_client()
if client is None:
    print("Warning: HDFS connection initialization failed, subsequent operations may be affected")

trainingHistory = []
class WebService(ServiceBase):
    training_phase = "not_started"  # not_started, loading_data, training, completed, failed
    training_start_time = None
    data_loading_start_time = None

    def __init__(self):
        super().__init__()
        self.udc = None

    @staticmethod
    def create_spark_session():
        """create new Spark Session"""
        conf = (SparkConf().setMaster("local[*]").setAppName(f"ModelTraining_{uuid.uuid4().hex[:8]}").set(
            "spark.executor.memory", "2g").set("spark.driver.memory", "2g").set("spark.executor.cores", "1").set(
            "spark.default.parallelism", "4").set("spark.sql.shuffle.partitions", "4").set("spark.network.timeout",
                                                                                           "300s").set(
            "spark.executor.heartbeatInterval", "30s").set("spark.sql.adaptive.enabled", "true").set(
            "spark.sql.adaptive.coalescePartitions.enabled", "true").set("spark.serializer",
                                                                         "org.apache.spark.serializer.KryoSerializer").set(
            "spark.driver.extraJavaOptions", "-XX:+UseG1GC").set("spark.executor.extraJavaOptions", "-XX:+UseG1GC"))

        sc = SparkContext(conf=conf)
        spark = SparkSession.builder.config(conf=conf).getOrCreate()

        return sc, spark

    @staticmethod
    def cleanup_spark_session(sc, spark):
        """cleanup Spark Session"""
        try:
            if spark:
                spark.stop()
            if sc:
                sc.stop()
            # Force garbage collection
            gc.collect()
            time.sleep(1)  # Give Spark some time to clean up
        except Exception as e:
            print(f"Error cleaning up Spark session: {e}")

    @staticmethod
    def set_training_phase(phase):
        """Set training phase status"""
        try:
            WebService.training_phase = phase
            print(f"[Phase] Training phase updated: {phase}")
            # Immediately record phase changes
            if phase == "loading_data":
                WebService.start_data_loading()
            elif phase == "training":
                WebService.stop_data_loading()
                WebService.start_training_timing()
            elif phase == "completed" or phase == "failed":
                WebService.stop_training_timing()
            return f"success: Phase set to {phase}"
        except Exception as e:
            print(f"Failed to set training phase: {e}")
            return f"fail: {str(e)}"

    @rpc(_returns=String)
    def get_training_phase(self):
        try:
            print(f"[Phase]: {WebService.training_phase}")
            return WebService.training_phase
        except Exception as e:
            print(f"Failed to get training phase: {e}")
            return "not_started"

    @rpc(_returns=String)
    def get_training_progress(self):
        try:
            global trainingHistory
            print('Retrieved training data', trainingHistory[-1])
            if trainingHistory:
                print(f'Latest record: epoch={trainingHistory[-1].get("epoch", "N/A")}, '
                      f'status={trainingHistory[-1].get("status", "N/A")}')
            return json.dumps(trainingHistory)

        except Exception as e:
            print(f"Failed to get training progress: {e}")
            return json.dumps([])

    @staticmethod
    def record_training_progress(epoch, error, max_epochs, status="training", **kwargs):
        global trainingHistory
        try:
            current_time = datetime.now()
            timestamp = current_time.timestamp()
            time_str = current_time.strftime("%H:%M:%S")
            if epoch == 0:
                return
            error = float(error) if error is not None else 0.0
            error = np.clip(error, 0, 1e6)

            progress_data = {"epoch": epoch if epoch is not None else 0,
                             "error": error,
                             "max_epochs": max_epochs,
                             # "training_duration": 0.0,
                             "timestamp": timestamp,
                             "time_str": time_str,
                             "progress_percent": 0,
                             "status": status,
                             "datetime": current_time.isoformat()}

            current_time_seconds = time.time()

            # Calculate data loading duration
            if WebService.data_loading_start_time:
                data_loading_duration = current_time_seconds - WebService.data_loading_start_time
                progress_data["data_loading_duration"] = round(data_loading_duration, 2)

            # Calculate training duration - calculated in all phases
            if WebService.training_start_time:
                training_duration = current_time_seconds - WebService.training_start_time
                progress_data["training_duration"] = round(training_duration, 4)

            # Calculate Pre
            if status == "loading_data":
                loading_progress = kwargs.get('data_loading_progress', 0)
                progress_data["progress_percent"] = min(int(loading_progress), 100)
            else:
                progress_percent = int((epoch / max_epochs) * 100) if max_epochs > 0 else 0
                progress_data["progress_percent"] = min(progress_percent, 100)

            if kwargs:
                progress_data.update(kwargs)

            print(f"[Progress] epoch={epoch}, error={error:.6f}, "
                  f"training_duration={progress_data['training_duration']:.2f}s, "
                  f"status={status}")

            trainingHistory.append(progress_data)

        except Exception as e:
            print(f"Error: {e}")
            traceback.print_exc()

    @staticmethod
    def start_data_loading():
        """开始数据加载计时（确保使用正确的时间戳）"""
        WebService.data_loading_start_time = time.time()
        # 打印调试信息，确认时间戳
        print(f"[Timing] 开始数据加载计时: {WebService.data_loading_start_time} "
              f"(当前时间: {time.time()})")

    @staticmethod
    def stop_data_loading():
        """
        结束数据加载计时，返回数据加载耗时（秒）。
        如果尚未开始加载，则返回 0.0 并打印警告。
        """
        if WebService.data_loading_start_time is None:
            print("[Timing] 警告：数据加载计时尚未开始，无法停止")
            return 0.0

        end_time = time.time()
        loading_duration = end_time - WebService.data_loading_start_time
        print(f"[Timing] 数据加载结束，总耗时: {loading_duration:.2f}秒")

        # 可选：重置计时器，避免干扰后续加载
        WebService.data_loading_start_time = None

        return loading_duration

    @staticmethod
    def start_training_timing():
        """开始训练计时（数据加载结束，训练开始）"""
        WebService.training_start_time = time.time()
        if WebService.data_loading_start_time:
            data_loading_time = WebService.training_start_time - WebService.data_loading_start_time
            print(f"[Timing] 数据加载完成，耗时: {data_loading_time:.2f}秒")  # 明确标注秒
            print(f"[Timing] 开始训练计时: {WebService.training_start_time}")
        else:
            print(f"[Timing] 开始训练计时（无数据加载记录）: {WebService.training_start_time}")

    @staticmethod
    def stop_training_timing():
        """
        结束训练计时，计算并返回训练总时长（秒）。
        如果尚未开始计时，则返回 0.0 并打印警告。
        """
        if WebService.training_start_time is None:
            print("[Timing] 警告：训练计时尚未开始，无法停止")
            return 0.0

        end_time = time.time()
        training_duration = end_time - WebService.training_start_time
        print(f"[Timing] 训练结束，总耗时: {training_duration:.2f}秒")

        # 重置计时器，避免影响后续训练
        WebService.training_start_time = None

        return training_duration

    @staticmethod
    def clear_timing():
        """清空计时器"""
        WebService.data_loading_start_time = None
        WebService.training_start_time = None
        print("[Timing] 计时器已清空")

    # 3. 在训练开始前确保清空计时
    @staticmethod
    def clear_training_history():
        """清空训练历史 """
        global trainingHistory
        try:
            trainingHistory = []
            # 清空计时（关键修复）
            WebService.clear_timing()
            # 添加初始准备状态
            trainingHistory.append({
                "epoch": 1,
                "timestamp": datetime.now().timestamp(),  # 使用正确的时间戳（秒）
                "time_str": datetime.now().strftime("%H:%M:%S"),
                "progress_percent": 0,
                "status": "preparing",
                "training_duration": 0.0  # 初始化时长为0
            })
            print("已清空训练历史和计时器，添加准备状态")
        except Exception as e:
            print(f"清空训练历史时出错: {e}")

    @staticmethod
    def inverse_transform_col(scaler, y, n_col):
        '''scaler是对包含多个feature的X拟合的,y对应其中一个feature,n_col为y在X中对应的列编号.返回y的反归一化结果'''
        y = y.copy()
        y -= scaler.min_[n_col]
        y /= scaler.scale_[n_col]
        return y

    @staticmethod
    def detect_delimiter(line):
        # 尝试检测常见的分隔符
        delimiters = [',', '\t', ';', ' ', '|']
        delimiter_counts = {}

        for delimiter in delimiters:
            count = line.count(delimiter)
            delimiter_counts[delimiter] = count

        # 选择出现次数最多的分隔符
        if delimiter_counts:
            return max(delimiter_counts, key=delimiter_counts.get)
        else:
            return None

    @staticmethod
    def load_data(file_path):
        """增强的数据加载方法"""
        # 创建独立的Spark会话
        sc, spark = WebService.create_spark_session()
        print("load_data方法，[Spark] 创建新的Spark会话")
        try:
            # 尝试不同的编码方式
            encodings = ['utf-8', 'gbk', 'latin-1', 'iso-8859-1']

            for encoding in encodings:
                try:
                    # 加载数据并检测分隔符
                    first_line = spark.read.text(file_path).first().value
                    delimiter = WebService.detect_delimiter(first_line)

                    if delimiter is None:
                        raise ValueError("无法检测到分隔符，请手动指定分隔符")

                    print(f"检测到的分隔符: '{delimiter}'，编码: {encoding}")

                    data = spark.read.csv(file_path, header=True, inferSchema=True, sep=delimiter, encoding=encoding)

                    # 清理空列
                    empty_cols = [col for col in data.columns if col in ['', '_c0']]
                    if empty_cols:
                        data = data.drop(*empty_cols)

                    pandas_df = data.toPandas()

                    # 检查数据质量
                    if pandas_df.empty:
                        continue

                    print(f"成功加载数据: {pandas_df.shape}")
                    return pandas_df

                except Exception as e:
                    print(f"使用编码 {encoding} 失败: {e}")
                    continue

            raise ValueError("所有编码方式都失败，无法加载数据")

        except Exception as e:
            print(f"数据加载失败: {e}")
            raise
        finally:
            # 确保Spark会话被清理
            if sc or spark:
                print("[Spark] 清理Spark会话")
                WebService.cleanup_spark_session(sc, spark)

    @rpc(String, ByteArray, _returns=String)
    def upload(self, filename, fileContent):
        # 创建独立的Spark会话
        sc, spark = WebService.create_spark_session()
        print("upload方法， [Spark] 创建新的Spark会话")
        try:

            # 确保 fileContent 是 bytes 类型
            print(f"接收到的文件名: {filename}", f"接收到的文件内容类型: {type(fileContent)}", fileContent)
            if isinstance(fileContent, tuple):
                # 如果 fileContent 是元组，尝试取出其中的第一个元素
                fileContent = fileContent[0]  # 取元组的第一个元素

            if not isinstance(fileContent, bytes):
                raise ValueError("fileContent is not a byte-like object")

                # 接下来根据文件类型处理
            if filename.lower().endswith('.csv'):

                try:
                    print('处理 CSV 文件')
                    data = fileContent.decode('utf-8')  # 使用 UTF-8 解码
                    lines = data.splitlines()  # 按行分割
                    # 创建一个 RDD
                    rdd = sc.parallelize(lines).coalesce(1)  # coalesce(1)强制生成1个文件
                    # 保存到 HDFS
                    hdfs_path = f"hdfs://{serverIP}:{serverHadoopPort}/user/{filename}"
                    rdd.saveAsTextFile(hdfs_path)
                except Exception as e:
                    print(f"上传csv文件时出错：{e}")
                    traceback.print_exc()
                    return f"失败：{str(e)}"

                return "success"

            if filename.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp')):
                print(f'处理图像文件: {filename}')
                # 直接将二进制数据写入HDFS（无需解码为文本）
                hdfs_path = f"hdfs://{serverIP}:{serverHadoopPort}/user/{filename}"
                # 使用hdfs客户端直接写入二进制文件（避免RDD文本处理）
                with client.write(hdfs_path, overwrite=True) as writer:
                    writer.write(fileContent)
                return "success: 图像上传完成"

            elif filename.lower().endswith('.txt'):
                print('处理 TXT 文件')
                print(fileContent)
                # 保存文件到 HDFS
                sc.parallelize(fileContent.decode('utf-8').splitlines()).saveAsTextFile(
                    f"hdfs://{serverIP}:{serverHadoopPort}/user/{filename}")
                # 初始化 udc 为字典，如果它还没有被初始化
                if self.udc is None:
                    self.udc = {}
                # 将文件路径存储到上下文的 udc 成员中
                self.udc['filepath'] = f'hdfs://{serverIP}:{serverHadoopPort}/user/{filename}'

                print("文件已保存到 HDFS:", self.udc['filepath'])
                return "success"

            elif filename.lower().endswith('.xls') or filename.lower().endswith('.xlsx'):
                print('处理 XLS 文件')
                # 确保 fileContent 是 bytes 类型
                excel_data = io.BytesIO(fileContent)  # 将字节数据转换为 BytesIO 以便 Pandas 使用
                df = pd.read_excel(excel_data)  # 读取 Excel 文件
                # 将 DataFrame 保存为 CSV 到 HDFS
                hdfs_path = f"hdfs://{serverIP}:{serverHadoopPort}/user/{filename.split('.')[0]}.csv"  # 保存为 CSV 格式
                df.to_csv(hdfs_path, index=False)  # 使用 pandas 保存文件
                return "success"
            return 'fail'

        except Py4JJavaError as e:
            if "FileAlreadyExistsException" in str(e):
                print("文件已存在，请检查路径或删除已存在的文件。")
                return "fail: 文件目录已存在，请检查路径或删除已存在的文件。"
            else:
                print(f"发生其他异常：{e}")
                return f"fail: 发生其他异常：{e}"
        except Exception as e:
            print(f"发生异常：{e}")
            return f"fail: 发生异常：{e}"
        finally:
            # 确保Spark会话被清理
            if sc or spark:
                print("[Spark] 清理Spark会话")
                WebService.cleanup_spark_session(sc, spark)

    @rpc(String, Integer, Integer, Float, String, _returns=String)
    def start_training(self, model_type, hidden_layer_sizes, max_iter, learning_rate, filename):
        WebService.clear_training_history()
        try:
            def training_task():
                try:
                    result = 'mess'
                    # 使用 Spark 进行模型训练
                    file_path = f"hdfs://{serverIP}:{serverHadoopPort}{filename}"
                    print(f"开始训练模型[{model_type}]，使用文件: {file_path}")
                    if model_type == 'train_bpnn_classifier':
                        result = WebService.train_bpnn_classifier(file_path, hidden_layer_sizes, learning_rate, max_iter)
                    elif model_type == 'train_bpnn_regressor':
                        result = WebService.train_bpnn_regressor(file_path, hidden_layer_sizes, learning_rate, max_iter)
                    elif model_type == 'custom':
                        result = WebService.train_bpnn_custom(file_path, hidden_layer_sizes, learning_rate, max_iter)
                    elif model_type == 'train_cnn_img_classifier':
                        result = WebService.train_cnn_image_classifier(file_path, hidden_layer_sizes, learning_rate,
                                                                       max_iter)
                    # elif model_type == 'train_yolov8_img_classifier':
                    #     result = TestWebService.YoloV8(file_path, hidden_layer_sizes, learning_rate, max_iter)

                    # print(result)
                    # return f"模型训练完成：{result['weights']}，准确率: {result['accuracy']}"
                    print("训练结果:", result)
                except Exception as e:
                    print(f"训练线程发生错误: {e}")
                    traceback.print_exc()

            # 启动训练线程
            thread = threading.Thread(target=training_task)
            thread.start()

            return "训练已开始，请查看进度。"
        except Exception as e:
            return f"失败：{str(e)}"

    @rpc(Unicode(nillable=True), _returns=Array(String))
    def file_selecting(self, current_path=None):
        """
        获取指定路径下的所有子目录和文件
        current_path: 当前路径，如果为None则从根目录开始
        返回格式: 每个元素为"类型:路径"，类型为DIR(目录)或FILE(文件)
        """
        if current_path is None or current_path == "":
            hdfs_dir = '/user'  # 默认根目录
        else:
            # 处理路径中的特殊情况（如多个斜杠）
            hdfs_dir = current_path.rstrip('/')  # 确保路径末尾没有斜杠

        try:
            # 获取指定目录下的所有项目（文件和目录）
            file_list = client.list(hdfs_dir)
            if not file_list:
                print(f"路径 {hdfs_dir} 下没有任何内容")
                return []

            items = []
            for item in file_list:
                # 正确拼接子项目路径（避免双斜杠问题）
                item_path = f"{hdfs_dir}/{item}" if hdfs_dir != '/' else f"/{item}"

                try:
                    # 检查项目类型
                    status = client.status(item_path)
                    if status['type'] == 'DIRECTORY':
                        items.append(f"DIR:{item_path}")  # 目录标识
                    else:
                        items.append(f"FILE:{item_path}")  # 文件标识
                except Exception as e:
                    # 获取状态失败时，默认按文件处理（保留项目不丢失）
                    print(f"无法获取 {item_path} 的状态，按文件处理: {e}")
                    items.append(f"FILE:{item_path}")

            print(f"在路径 {hdfs_dir} 中找到内容: {items}")
            return items  # 返回包含类型和路径的列表

        except Exception as e:
            print(f"获取 HDFS 内容失败: {e}")
            return []

    @staticmethod
    def train_bpnn_classifier(file_path, hidden_layer_sizes, learning_rate, max_iter):
        WebService.clear_training_history()  # 清空历史记录
        try:
            WebService.set_training_phase('loading_data')
            WebService.record_training_progress(0, None, max_iter, "loading_data")
            df = WebService.load_data(file_path)
            if df.empty:
                raise ValueError("空数据框，未加载到任何样本。")

            print(f"数据形状: {df.shape}")
            print(f"列名: {df.columns.tolist()}")
            print(f"数据类型:\n{df.dtypes}")

            # 数据预处理 - 处理非数值列
            df_processed = df.copy()

            # 识别并处理非数值列
            non_numeric_columns = []
            for col in df_processed.columns:
                if df_processed[col].dtype == 'object':
                    non_numeric_columns.append(col)
                    try:
                        # 尝试转换为数值
                        df_processed[col] = pd.to_numeric(df_processed[col], errors='coerce')
                        # 如果转换后有很多NaN，说明是分类变量，使用标签编码
                        if df_processed[col].isna().sum() > len(df_processed) * 0.5:
                            from sklearn.preprocessing import LabelEncoder
                            le = LabelEncoder()
                            df_processed[col] = le.fit_transform(df_processed[col].astype(str))
                    except:
                        # 使用标签编码处理分类变量
                        from sklearn.preprocessing import LabelEncoder
                        le = LabelEncoder()
                        df_processed[col] = le.fit_transform(df_processed[col].astype(str))

            if non_numeric_columns:
                print(f"处理的非数值列: {non_numeric_columns}")

            # 删除仍然包含NaN的行
            df_processed = df_processed.dropna()
            if df_processed.empty:
                raise ValueError("数据预处理后为空，请检查数据格式。")

            print(f"预处理后数据形状: {df_processed.shape}")

            features = df_processed.drop(df_processed.columns[-1], axis=1).values
            labels = df_processed[df_processed.columns[-1]].values

            # 确保标签是数值类型
            if labels.dtype == 'object':
                from sklearn.preprocessing import LabelEncoder
                le = LabelEncoder()
                labels = le.fit_transform(labels)

            scaler = StandardScaler()
            features = scaler.fit_transform(features)
            X_train, X_test, y_train, y_test = train_test_split(features, labels, test_size=0.2, random_state=42)

            classifier = MLPClassifier(hidden_layer_sizes=(hidden_layer_sizes,), learning_rate_init=learning_rate,
                                       max_iter=1,  # 每次只训练一个epoch
                                       random_state=42, verbose=False, warm_start=True  # 允许增量训练
                                       )
            print("[BPNN] 数据加载完成，开始训练...")
            WebService.set_training_phase("training")
            # 手动迭代训练
            for epoch in range(1, max_iter + 1):
                if epoch == 1:
                    classifier.fit(X_train, y_train)
                else:
                    classifier.partial_fit(X_train, y_train)
                # 计算准确率
                y_pred = classifier.predict(X_test)
                accuracy = accuracy_score(y_test, y_pred)

                # 统一记录进度
                train_loss = classifier.loss_
                if hasattr(classifier, 'loss_') and classifier.loss_ < 0.01:
                    # 提前终止条件
                    WebService.record_training_progress(epoch, classifier.loss_, max_iter, "completed")
                    WebService.set_training_phase("completed")
                    print("训练提前完成：损失已达到阈值")
                    break
                elif epoch == max_iter:
                    WebService.record_training_progress(epoch, train_loss, max_iter, "completed")
                    WebService.set_training_phase("completed")
                else:
                    WebService.record_training_progress(epoch, train_loss, max_iter, "training",
                                                        accuracy=round(accuracy, 4))
                    print(f"Epoch {epoch + 1}/{max_iter} - Loss: {train_loss:.4f}, Accuracy: {accuracy:.4f}")
                    print("训练正常完成")

            # 最终评估
            y_pred_final = classifier.predict(X_test)
            final_accuracy = accuracy_score(y_test, y_pred_final)

            y_prob = classifier.predict_proba(X_test)
            mse = mean_squared_error(y_test, y_prob[:, 1])  # 对于二分类，使用正类的概率

            print(f"最终准确率: {final_accuracy:.4f}")
            print(f"最终MSE: {mse:.4f}")

            return {"accuracy": final_accuracy, "mse": mse,  # 添加MSE
                    "status": "success", "model_path": f"hdfs://{serverIP}:{serverHadoopPort}/user/bpnn_classifier_model"}

        except Exception as e:
            print(f"BPNN分类器训练错误：{e}")
            traceback.print_exc()
            WebService.record_training_progress(max_iter, None, max_iter, "failed", error_message=str(e))
            WebService.set_training_phase("failed")
            return {"status": "error", "message": f"模型训练失败: {str(e)}"}

    @staticmethod
    def train_bpnn_regressor(file_path, hidden_layer_sizes, learning_rate, max_epoch):
        """
        训练 BP 神经网络回归模型
        :param file_path: 数据文件路径
        :param hidden_layer_sizes: 隐藏层神经元数量
        :param learning_rate: 学习率
        :param max_epoch: 最大迭代次数
        :return: 模型训练结果
        """
        WebService.clear_training_history()  # 清空历史记录
        sc = None
        spark = None
        try:
            WebService.set_training_phase("loading_data")
            WebService.record_training_progress(0, None, max_epoch, "loading_data")

            print('file_path, hidden_layer_sizes, learning_rate, max_iter', file_path, hidden_layer_sizes,
                  learning_rate, max_epoch)

            # 创建独立的Spark会话
            sc, spark = WebService.create_spark_session()
            print("[Spark] 创建新的Spark会话")

            # 处理 hidden_layer_sizes 类型
            if isinstance(hidden_layer_sizes, int):
                hidden_layer_sizes = (hidden_layer_sizes,)
            elif isinstance(hidden_layer_sizes, list):
                hidden_layer_sizes = tuple(hidden_layer_sizes)
            print('file_path', file_path)

            # 从 HDFS 加载数据
            file_content = sc.textFile(file_path)  # 读取文件，获取RDD
            first_few_lines = file_content.take(10)

            print("=== 数据文件分析 ===")
            print(f"第一行内容: '{first_few_lines[0]}'")
            print(f"第二行内容: '{first_few_lines[1]}'")

            # 分析分隔符和列数
            header_line = first_few_lines[0]
            data_line = first_few_lines[1]

            # 多种方式分析分隔符
            space_split_header = header_line.split()
            space_split_data = data_line.split()

            print(f"使用split()分割标题行得到 {len(space_split_header)} 列: {space_split_header}")
            print(f"使用split()分割数据行得到 {len(space_split_data)} 列: {space_split_data}")

            # 检测是否包含header
            has_header = any(not col.replace('.', '').replace('-', '').isdigit() for col in space_split_header)
            print(f"检测到数据包含header: {has_header}")

            if has_header:
                column_names = space_split_header
                print(f"使用header作为列名: {column_names}")
                # 过滤掉header行
                data_rdd = file_content.filter(lambda line: line.strip() != header_line.strip())
            else:
                # 如果没有header，使用默认列名
                actual_columns = len(space_split_data)
                column_names = [f"feature_{i}" for i in range(actual_columns - 1)] + ["target"]
                print(f"使用默认列名: {column_names}")
                data_rdd = file_content

            actual_num_columns = len(column_names)
            print(f"实际列数: {actual_num_columns}")

            # 创建schema
            from pyspark.sql.types import StructType, StructField, DoubleType
            schema_fields = []
            for col_name in column_names:
                schema_fields.append(StructField(col_name, DoubleType(), True))

            schema = StructType(schema_fields)
            print(f"创建的Schema有 {len(schema_fields)} 个字段")

            # 定义数据解析函数 - 处理多个空格的情况
            def parse_line(line):
                try:
                    # 使用split()自动处理多个空格
                    values = line.strip().split()

                    # 确保数据长度与schema匹配
                    if len(values) != actual_num_columns:
                        print(f"警告: 行数据列数不匹配 - 期望{actual_num_columns}, 实际{len(values)}")
                        print(f"行内容: {line}")

                        # 截断或填充数据
                        if len(values) > actual_num_columns:
                            values = values[:actual_num_columns]
                            print(f"截断到 {actual_num_columns} 列")
                        else:
                            # 用0填充缺失的列
                            values = values + [0.0] * (actual_num_columns - len(values))
                            print(f"填充到 {actual_num_columns} 列")

                    # 转换为float，处理可能的转换错误
                    float_values = []
                    for val in values:
                        try:
                            float_val = float(val)
                            float_values.append(float_val)
                        except ValueError:
                            print(f"无法转换为float: '{val}'，使用0.0代替")
                            float_values.append(0.0)

                    return float_values

                except Exception as e:
                    print(f"数据解析错误: {e}")
                    print(f"问题行: {line}")
                    # 返回默认值
                    return [0.0] * actual_num_columns

            # 转换数据
            parsed_rdd = data_rdd.map(parse_line)
            # 创建DataFrame
            df = spark.createDataFrame(parsed_rdd, schema)

            print("=== 数据加载成功 ===")
            print("DataFrame Schema:")
            df.printSchema()

            print(f"数据形状: {df.count()} 行, {len(df.columns)} 列")

            print("DataFrame 前5行:")
            df.show(5, truncate=False)

            print("DataFrame 的 Schema：")
            df.printSchema()

            # 转换为浮点数
            for column in df.columns:
                df = df.withColumn(column, df[column].cast('float'))

            header = df.columns
            print("Header columns:", header)

            df = df.toPandas().astype(float)
            # 数据归一化
            min_max_scaler = preprocessing.MinMaxScaler()
            df0 = min_max_scaler.fit_transform(df)
            df = pd.DataFrame(df0, columns=df.columns)

            x, y = df.iloc[:, :-1], df.iloc[:, -1]

            # 划分训练集和测试集（80% 训练集，20% 测试集）
            test_size = 0.2  # 测试集比例

            # 计算测试集的样本数量
            cut = int(len(df) * test_size)
            # 划分训练集和测试集
            x_train, x_test = x.iloc[:-cut], x.iloc[-cut:]
            y_train, y_test = y.iloc[:-cut], y.iloc[-cut:]

            # 转换为 NumPy 数组
            x_train, x_test = x_train.values, x_test.values
            y_train, y_test = y_train.values, y_test.values

            # 构造 layers
            layers = [x_train.shape[1]] + list(hidden_layer_sizes) + [1]

            bp1 = BPNNRegression(layers)

            # 准备训练数据
            train_data = [[sx.reshape(-1, 1), sy.reshape(1, 1)] for sx, sy in zip(x_train, y_train)]
            test_data = [np.reshape(sx, (-1, 1)) for sx in x_test]

            # 神经网络训练
            bp1.MSGD(train_data, max_epoch, len(train_data), learning_rate)
            # 最终预测和指标计算
            y_predict = bp1.predict(test_data)
            y_pre = np.array(y_predict).reshape(-1)

            # 反归一化
            y_pre = WebService.inverse_transform_col(min_max_scaler, y_pre, n_col=0)
            y_test = WebService.inverse_transform_col(min_max_scaler, y_test, n_col=0)

            # 计算评估指标
            mae = mean_absolute_error(y_pre, y_test)
            mse = mean_squared_error(y_pre, y_test)
            mape = np.mean(np.abs((y_pre - y_test) / (y_test + 1e-8))) * 100  # 避免除零
            r2 = metrics.r2_score(y_test, y_pre)
            # ========== 新增：计算回归准确率 ==========
            # 方法1：基于相对误差的准确率
            relative_errors = np.abs((y_pre - y_test) / (y_test + 1e-8))

            # 定义不同的误差阈值
            thresholds = [0.05, 0.10, 0.15, 0.20]  # 5%, 10%, 15%, 20%
            accuracies = {}

            for threshold in thresholds:
                accuracy = np.mean(relative_errors <= threshold) * 100
                accuracies[f'accuracy_{int(threshold * 100)}%'] = round(accuracy, 2)
                print(f"准确率(相对误差≤{threshold * 100}%): {accuracy:.2f}%")

            # 方法2：基于绝对误差的准确率（如果目标变量范围固定）
            target_range = np.max(y_test) - np.min(y_test)
            absolute_thresholds = [target_range * 0.05, target_range * 0.1, target_range * 0.15]

            for i, abs_threshold in enumerate(absolute_thresholds):
                accuracy_abs = np.mean(np.abs(y_pre - y_test) <= abs_threshold) * 100
                accuracies[f'accuracy_abs_{5 * (i + 1)}%_range'] = round(accuracy_abs, 2)
                print(f"准确率(绝对误差≤{abs_threshold:.2f}): {accuracy_abs:.2f}%")

            # 方法3：R²作为准确率的另一种表示
            r2_accuracy = max(0, r2) * 100  # R²可能为负，确保非负
            accuracies['r2_based_accuracy'] = round(r2_accuracy, 2)
            print(f"基于R²的准确率: {r2_accuracy:.2f}%")

            # 画图，展示在测试集上的表现
            draw = pd.concat([pd.DataFrame(y_test), pd.DataFrame(y_pre)], axis=1)
            draw.plot(figsize=(12, 6))
            plt.legend(('real', 'predict'), loc='upper right', fontsize='15')
            plt.title("Test Data", fontsize='30')
            plt.show()

            # ========== 输出所有指标 ==========
            print('=== 测试集评估结果 ===')
            print(f'MAE: {mae:.4f}，MSE: {mse:.4f}，MAPE: {mape:.4f}%，R2 Score: {r2:.4f}')
            print('=== 回归准确率 ===')
            for acc_name, acc_value in accuracies.items():
                print(f'{acc_name}: {acc_value}%')

            # 保存最终结果到 JSON 文件
            result_data = {"y_test": y_test.tolist(), "y_pre": y_pre.tolist(), "mae": mae, "mse": mse, "mape": mape,
                           "r2": r2, "accuracies": accuracies,  # 新增准确率字典
                           "regression_metrics": {"best_accuracy": max(accuracies.values()),
                                                  "primary_accuracy": accuracies.get('accuracy_10%', 0),
                                                  # 以10%误差作为主要准确率
                                                  "r2_accuracy": r2_accuracy}}

            regression_history = 'result_regression.json'
            with open(regression_history, 'w') as f:
                print('写入数据')
                f.write(json.dumps(result_data))

            # 将本地文件上传到 HDFS，覆盖旧文件
            hdfs_path = f"hdfs://{serverIP}:{serverHadoopPort}/user/{regression_history}"
            hdfs_upload_path = f"/user/{regression_history}"
            # 使用 Hadoop API 删除已存在的文件夹

            try:
                # 检查文件或目录是否存在
                if client.status(hdfs_upload_path):
                    print(f"文件夹已存在: {hdfs_upload_path}")

                    # 删除已存在的文件夹
                    result = call(["C:\\hadoop-273\\bin\\hdfs.cmd", "dfs", "-rm", "-r", hdfs_path])

                    if result == 0:  # 检查删除结果
                        print(f"成功删除已存在的文件夹: {hdfs_path}")
                    else:
                        print(f"删除文件夹时出错，错误代码: {result}")
                else:
                    print(f"文件夹不存在: {hdfs_upload_path}")

                    # 上传新文件
                sc.parallelize([json.dumps(result_data)]).saveAsTextFile(hdfs_path)
                aa = sc.textFile(hdfs_path).cache()

                print("文件已更新到 HDFS:", hdfs_path, 'trainingHistory内容:', aa.collect())

            except Exception as e:
                traceback.print_exc()
                print(f"处理过程中出错: {e}")

            # 构造返回信息，包含准确率
            primary_acc = accuracies.get('accuracy_10%', accuracies.get('r2_based_accuracy', 0))
            result_msg = (f'MAE: {mae:.4f}, MSE: {mse:.4f}, MAPE: {mape:.4f}%, R2: {r2:.4f}, '
                          f'准确率: {primary_acc}%')

            print(f"训练完成: {result_msg}")
            return result_msg

        except FileNotFoundError:
            print("文件未找到，请检查路径和文件名。")
            traceback.print_exc()
            return "失败：文件未找到"
        except Exception as e:
            print(f"发生错误regress：{e}")
            print('发生错误regress222222', traceback.format_exc())

            traceback.print_exc()
            return f"失败：{str(e)}"
        finally:
            # 确保Spark会话被清理
            if sc or spark:
                print("[Spark] 清理Spark会话")
                WebService.cleanup_spark_session(sc, spark)

    @staticmethod
    def train_bpnn_custom(file_path, hidden_layer_sizes, learning_rate, max_iter):
        """
        训练自定义 BP 神经网络模型
        :param file_path: 数据文件路径
        :param hidden_layer_sizes: 隐藏层神经元数量
        :param learning_rate: 学习率
        :param max_iter: 最大迭代次数
        :return: 模型训练结果
        """
        sc = None
        spark = None

        try:
            # 创建独立的Spark会话
            sc, spark = WebService.create_spark_session()
            print("train_bpnn_custom， [Spark] 创建新的Spark会话")

            first_line = spark.read.text(file_path).first().value
            delimiter = WebService.detect_delimiter(first_line)
            if delimiter is None:
                raise ValueError("无法检测到分隔符，请手动指定分隔符")
            print(f"检测到的分隔符: '{delimiter}'")
            # 根据检测到的分隔符读取文件
            data = spark.read.csv(file_path, header=True, inferSchema=True, sep=delimiter, encoding='utf-8')
            # 显示数据框
            # data.show()
            # 获取表头
            header = data.columns
            print("Header columns:", header)

            df = data.toPandas()

            # 打印数据形状与内容以调试
            print("DataFrame shape:", df.shape)
            print("DataFrame head:\n", df.head())

            # 数据预处理
            if df.empty:
                raise ValueError("空数据框，未加载到任何样本。")
            header = df.columns

            # 数据预处理
            features = df.drop(df.columns[-1], axis=1).values
            labels = df[df.columns[-1]].values

            # 数据标准化
            scaler = StandardScaler()
            features = scaler.fit_transform(features)

            # 划分训练集和测试集
            X_train, X_test, y_train, y_test = train_test_split(features, labels, test_size=0.2, random_state=42)

            # 创建 BP 神经网络
            if isinstance(labels[0], (int, float)):  # 回归问题
                model = MLPRegressor(hidden_layer_sizes=hidden_layer_sizes, learning_rate_init=learning_rate,
                                     max_iter=max_iter, random_state=42)
            else:  # 分类问题
                model = MLPClassifier(hidden_layer_sizes=hidden_layer_sizes, learning_rate_init=learning_rate,
                                      max_iter=max_iter, random_state=42)

            # 训练模型
            model.fit(X_train, y_train)

            # 评估模型
            if isinstance(labels[0], (int, float)):
                y_pred = model.predict(X_test)
                mse = mean_squared_error(y_test, y_pred)
                metric = mse
            else:
                y_pred = model.predict(X_test)
                accuracy = accuracy_score(y_test, y_pred)
                metric = accuracy

            # 保存模型
            model_path = "hdfs://localhost:9000/user/custom_bpnn_model"
            # 这里可以使用 joblib 或 pickle 保存模型到 HDFS
            # 例如：joblib.dump(model, model_path)

            return {"message": "模型训练完成", "metric": metric, "model_path": model_path}

        except Exception as e:
            return {"message": f"模型训练失败: {str(e)}"}
        finally:
            # 确保Spark会话被清理
            if sc or spark:
                print("[Spark] 清理Spark会话")
                WebService.cleanup_spark_session(sc, spark)

    @staticmethod
    def train_cnn_image_classifier(hdfs_root_path, hidden_layer_sizes, learning_rate, max_epoch):
        """ CNN图像分类训练 """

        WebService.clear_training_history()  # 清空历史记录
        num_classes = 24
        size_x, size_y = 128, 128
        # image_size = (128, 128)
        sc = None
        spark = None
        try:
            # 创建独立的Spark会话
            sc, spark = WebService.create_spark_session()
            print("train_cnn_image_classifier方法， [Spark] 创建新的Spark会话")

            # 1. 开始数据加载计时
            WebService.set_training_phase("loading_data")
            WebService.record_training_progress(0, None, max_epoch, "loading_data")

            print("[CNN] 设置训练阶段: 数据加载中")
            # -------------------------- 1. 路径配置 --------------------------
            hdfs_paths = {"train_label": f"{hdfs_root_path.rstrip('/')}/train_label.txt",
                          "test_label": f"{hdfs_root_path.rstrip('/')}/val_label.txt",
                          "img_dir": f"{hdfs_root_path.rstrip('/')}/24classify_img"}
            print(f"[CNN] HDFS路径配置完成: {hdfs_paths}")

            # -------------------------- 2. 数据集标签提取 --------------------------
            print("[CNN] 提取训练集标签数据...")

            def take_label(label_hdfs_path, dataset_name="训练集"):
                """数据标签提取器"""
                # 从 HDFS 加载数据
                label_df = sc.textFile(label_hdfs_path)  # 读取文件，获取RDD
                if label_df is None:
                    print(f"错误: 无法加载标签文件 {label_hdfs_path}")
                    return None, 0, 0
                label_data = label_df.collect()
                total_files = len(label_data)
                print(f"数据标签提取器: 加载了 {len(label_data)} 个标签")

                if total_files == 0:
                    print(f"警告: 标签文件 {label_hdfs_path} 为空")
                    return None, 0, 0

                print(f"[数据标签提取器] 使用 {len(label_data)} 个样本")
                print('提取数据集标签数据(前五行)：', label_data[:5], type(label_data))

                random.shuffle(label_data)
                label_set, label_img, label_img_label = [], [], []
                # 定期更新进度
                update_interval = max(1, total_files // 10)  # 每10%更新一次进度

                for i, line in enumerate(label_data):
                    line = list(map(str, line.split(' ')))
                    label_img_name = line[0]
                    img_path = os.path.join(hdfs_paths["img_dir"], label_img_name)
                    image_rdd = sc.binaryFiles(img_path)
                    print(f'读取文件：{img_path}')
                    image_data = image_rdd.map(WebService.process_image).collect()[0]

                    label_set.append(label_img_name)
                    label_img.append(image_data)
                    label_img_label.append(line[1].strip('\n'))

                    # 定期更新数据加载进度
                    if i % update_interval == 0 or i == total_files - 1:
                        progress_percent = (i + 1) / total_files * 100

                        print(f"[数据加载] {dataset_name}: {progress_percent:.1f}% ({i + 1}/{total_files})")

                label_img = np.array(label_img).astype('float32') / 255.0
                label_img_label = to_categorical(np.array(label_img_label), num_classes=num_classes)

                return label_set, label_img, label_img_label, total_files

            print("[CNN] 批量加载训练数据...")
            # 加载训练集和测试集，并更新进度
            train_set, train_img, train_label, train_total = take_label(hdfs_paths["train_label"], "训练集")
            test_set, test_img, test_label, test_total = take_label(hdfs_paths["test_label"], "测试集")

            print("[CNN] 数据集加载完成，开始模型训练...")
            train_datagen = ImageDataGenerator(rotation_range=30, width_shift_range=0.2, height_shift_range=0.2,
                                               shear_range=0.2, zoom_range=0.2, horizontal_flip=True,
                                               fill_mode='nearest')

            train_flow = train_datagen.flow(train_img, train_label, batch_size=80)
            model = Sequential()
            model.add(Conv2D(32, (3, 3), activation='relu', input_shape=(size_x, size_y, 3)))
            model.add(MaxPooling2D(pool_size=(2, 2)))
            model.add(Conv2D(64, (3, 3), activation='relu'))  # 13 : 78 不如12 ： 64
            model.add(MaxPooling2D(pool_size=(2, 2)))
            model.add(Flatten())
            model.add(Dense(128, activation='relu'))
            model.add(Dense(num_classes, activation='softmax'))  # 你一共分多少类，这里二十四类

            adam = Adam(learning_rate=learning_rate)

            model.compile(loss='categorical_crossentropy', optimizer=adam, metrics=['accuracy'])

            class CNNTrainingCallback(tf.keras.callbacks.Callback):
                def __init__(self, max_epochs):
                    super().__init__()
                    self.max_epochs = max_epochs
                    print("[Callback] 回调初始化完成")

                def on_train_begin(self, logs=None):
                    print("[Callback] 训练正式开始!")
                    WebService.set_training_phase("training")
                    WebService.record_training_progress(0, None, self.max_epochs, "training")

                def on_epoch_begin(self, epoch, logs=None):
                    print(f"[Callback] Epoch {epoch + 1} 开始")

                def on_epoch_end(self, epoch, logs=None):
                    current_epoch = epoch + 1
                    loss = logs.get('loss', 0)
                    accuracy = logs.get('accuracy', 0)
                    val_loss = logs.get('val_loss', 0)
                    val_accuracy = logs.get('val_accuracy', 0)
                    if current_epoch == self.max_epochs:
                        WebService.record_training_progress(current_epoch, loss, self.max_epochs, "completed",
                                                            accuracy=round(accuracy, 4))
                        WebService.set_training_phase("completed")
                    else:
                        print(f"[Callback] Epoch {current_epoch} 结束 - loss: {loss:.4f}, accuracy: {accuracy:.4f}")
                        WebService.record_training_progress(current_epoch, loss, self.max_epochs, "training",
                                                            accuracy=round(accuracy, 4), val_loss=val_loss,
                                                            val_accuracy=val_accuracy)
                def on_train_end(self, logs=None):
                    print("[FixedCallback] 训练完成!")

            callbacks = [CNNTrainingCallback(max_epoch)]
            hist = model.fit(train_flow, batch_size=120, epochs=max_epoch, verbose=1,
                             validation_data=(test_img, test_label), callbacks=callbacks, )

        except Exception as e:
            error_msg = f"CNN训练失败: {str(e)}"
            print(error_msg)
            import traceback
            traceback.print_exc()
            WebService.record_training_progress(max_epoch, None, max_epoch, "failed", error_message=str(e))
            WebService.set_training_phase("failed")
            return {"status": "failed", "error": error_msg}
        finally:
            # 确保Spark会话被清理
            if sc or spark:
                print("[Spark] 清理Spark会话")
                WebService.cleanup_spark_session(sc, spark)

    @staticmethod
    def process_image(file_data):
        file_path, binary_content = file_data
        # binary_content 已经是字节数组
        image_array = np.frombuffer(binary_content, dtype=np.uint8)
        img = cv.imdecode(image_array, cv.IMREAD_COLOR)
        if img is not None:
            img = cv.resize(img, (128, 128))
        return img


def sigmoid(x):
    '''
    激活函数
    '''
    return 1.0 / (1.0 + np.exp(-x))


def sigmoid_prime(x):
    return sigmoid(x) * (1 - sigmoid(x))


class BPNNRegression:
    '''
    神经网络回归与分类的差别在于：
    1. 输出层不需要再经过激活函数
    2. 输出层的 w 和 b 更新量计算相应更改
    '''

    def __init__(self, sizes):

        # 神经网络结构
        self.tmp_udc = {}
        self.num_layers = len(sizes)
        self.sizes = sizes

        # 初始化偏差，除输入层外， 其它每层每个节点都生成一个 biase 值（0-1）
        self.biases = [np.random.randn(n, 1) for n in sizes[1:]]
        # 随机生成每条神经元连接的 weight 值（0-1）
        self.weights = [np.random.randn(r, c) for c, r in zip(sizes[:-1], sizes[1:])]

    def feed_forward(self, a):
        '''
        前向传输计算输出神经元的值
        '''
        for i, b, w in zip(range(len(self.biases)), self.biases, self.weights):
            # 输出神经元不需要经过激励函数
            if i == len(self.biases) - 1:
                a = np.dot(w, a) + b
                break
            a = sigmoid(np.dot(w, a) + b)
        return a

    def MSGD(self, training_data, max_epoch, mini_batch_size, eta, error=0.01):
        '''
        小批量随机梯度下降法
        '''
        n = len(training_data)
        # 用于保存每个 epoch 的误差
        print("[BPNN_回归] 数据加载完成，开始训练...")
        WebService.set_training_phase("training")
        final_error = None
        for epoch in range(1, max_epoch + 1):
            try:
                # 随机打乱训练集顺序
                random.shuffle(training_data)
                # 根据小样本大小划分子训练集集合
                mini_batchs = [training_data[k:k + mini_batch_size] for k in range(0, n, mini_batch_size)]
                # 利用每一个小样本训练集更新 w 和 b
                for mini_batch in mini_batchs:
                    self.updata_WB_by_mini_batch(mini_batch, eta)

                # 迭代一次后结果
                final_error = self.evaluate(training_data)
                print("[MSGD]Epoch {0} Error {1}".format(epoch, final_error))

                if final_error < error:
                    # 提前终止时标记完成
                    WebService.record_training_progress(epoch, final_error, max_epoch, "completed")
                    WebService.set_training_phase("completed")
                    print("训练提前完成：误差已达到阈值")
                    break
                if epoch != max_epoch:
                    WebService.record_training_progress(epoch, final_error, max_epoch, "training")
                    print("[MSGD]Training Epoch {0} Error {1}".format(epoch, final_error))

                else:
                    WebService.record_training_progress(epoch, final_error, max_epoch, "completed")
                    WebService.set_training_phase("completed")
                    print("训练正常完成")

            except Exception as e:
                print(f"Epoch {epoch} 训练出错: {e}")
                WebService.record_training_progress(epoch, None, max_epoch, "failed", error_message=str(e))
                WebService.set_training_phase("failed")
                break

        return final_error

    def updata_WB_by_mini_batch(self, mini_batch, eta):
        '''
        利用小样本训练集更新 w 和 b
        mini_batch: 小样本训练集
        eta: 学习率
        '''
        # 创建存储迭代小样本得到的 b 和 w 偏导数空矩阵，大小与 biases 和 weights 一致，初始值为 0
        batch_par_b = [np.zeros(b.shape) for b in self.biases]
        batch_par_w = [np.zeros(w.shape) for w in self.weights]

        for x, y in mini_batch:
            # 根据小样本中每个样本的输入 x, 输出 y, 计算 w 和 b 的偏导
            delta_b, delta_w = self.back_propagation(x, y)
            # 累加偏导 delta_b, delta_w
            batch_par_b = [bb + dbb for bb, dbb in zip(batch_par_b, delta_b)]
            batch_par_w = [bw + dbw for bw, dbw in zip(batch_par_w, delta_w)]
        # 根据累加的偏导值 delta_b, delta_w 更新 b, w
        # 由于用了小样本，因此 eta 需除以小样本长度
        self.weights = [w - (eta / len(mini_batch)) * dw for w, dw in zip(self.weights, batch_par_w)]
        self.biases = [b - (eta / len(mini_batch)) * db for b, db in zip(self.biases, batch_par_b)]

    def back_propagation(self, x, y):
        '''
        利用误差后向传播算法对每个样本求解其 w 和 b 的更新量
        x: 输入神经元，行向量
        y: 输出神经元，行向量

        '''
        delta_b = [np.zeros(b.shape) for b in self.biases]
        delta_w = [np.zeros(w.shape) for w in self.weights]

        # 前向传播，求得输出神经元的值
        a = x  # 神经元输出值
        # 存储每个神经元输出
        activations = [x]
        # 存储经过 sigmoid 函数计算的神经元的输入值，输入神经元除外
        zs = []
        for b, w in zip(self.biases, self.weights):
            z = np.dot(w, a) + b
            zs.append(z)
            a = sigmoid(z)  # 输出神经元
            activations.append(a)
        # -------------
        activations[-1] = zs[-1]  # 更改神经元输出结果
        # -------------
        # 求解输出层δ
        # 与分类问题不同，Delta计算不需要乘以神经元输入的倒数
        # delta = self.cost_function(activations[-1], y) * sigmoid_prime(zs[-1])
        delta = self.cost_function(activations[-1], y)  # 更改后
        # -------------
        delta_b[-1] = delta
        delta_w[-1] = np.dot(delta, activations[-2].T)
        for lev in range(2, self.num_layers):
            # 从倒数第1层开始更新，因此需要采用-lev
            # 利用 lev + 1 层的 δ 计算 l 层的 δ
            z = zs[-lev]
            zp = sigmoid_prime(z)
            delta = np.dot(self.weights[-lev + 1].T, delta) * zp
            delta_b[-lev] = delta
            delta_w[-lev] = np.dot(delta, activations[-lev - 1].T)
        return (delta_b, delta_w)

    def evaluate(self, train_data):
        test_result = [[self.feed_forward(x), y] for x, y in train_data]
        return np.sum([0.5 * (x - y) ** 2 for (x, y) in test_result])

    def predict(self, test_input):
        test_result = [self.feed_forward(x) for x in test_input]
        return test_result

    def cost_function(self, output_a, y):
        '''
        损失函数
        '''
        return (output_a - y)

    pass
