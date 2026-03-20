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

            # Calculate Progress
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
        """Start data loading timing (ensure correct timestamp)"""
        WebService.data_loading_start_time = time.time()
        # Print debug info, confirm timestamp
        print(f"[Timing] Start data loading timing: {WebService.data_loading_start_time} "
              f"(current time: {time.time()})")

    @staticmethod
    def stop_data_loading():
        """
        Stop data loading timing, return data loading duration (seconds).
        If loading hasn't started, return 0.0 and print a warning.
        """
        if WebService.data_loading_start_time is None:
            print("[Timing] Warning: Data loading timing hasn't started, cannot stop")
            return 0.0

        end_time = time.time()
        loading_duration = end_time - WebService.data_loading_start_time
        print(f"[Timing] Data loading finished, total duration: {loading_duration:.2f} seconds")

        # Optional: Reset timer to avoid interfering with subsequent loading
        WebService.data_loading_start_time = None

        return loading_duration

    @staticmethod
    def start_training_timing():
        """Start training timing (data loading finished, training starts)"""
        WebService.training_start_time = time.time()
        if WebService.data_loading_start_time:
            data_loading_time = WebService.training_start_time - WebService.data_loading_start_time
            print(f"[Timing] Data loading completed, duration: {data_loading_time:.2f} seconds") # Explicitly mark seconds
            print(f"[Timing] Start training timing: {WebService.training_start_time}")
        else:
            print(f"[Timing] Start training timing (no data loading record): {WebService.training_start_time}")

    @staticmethod
    def stop_training_timing():
        """
        Stop training timing, calculate and return total training duration (seconds).
        If timing hasn't started, return 0.0 and print a warning.
        """
        if WebService.training_start_time is None:
            print("[Timing] Warning: Training timing hasn't started, cannot stop")
            return 0.0

        end_time = time.time()
        training_duration = end_time - WebService.training_start_time
        print(f"[Timing] Training finished, total duration: {training_duration:.2f} seconds")

        # Reset timer to avoid affecting subsequent training
        WebService.training_start_time = None

        return training_duration

    @staticmethod
    def clear_timing():
        """Clear timers"""
        WebService.data_loading_start_time = None
        WebService.training_start_time = None
        print("[Timing] Timers cleared")

    # 3. Ensure timers are cleared before training starts
    @staticmethod
    def clear_training_history():
        """Clear training history"""
        global trainingHistory
        try:
            trainingHistory = []
            # Clear timers (key fix)
            WebService.clear_timing()
            # Add initial preparation status
            trainingHistory.append({
                "epoch": 1,
                "timestamp": datetime.now().timestamp(), # Use correct timestamp (seconds)
                "time_str": datetime.now().strftime("%H:%M:%S"),
                "progress_percent": 0,
                "status": "preparing",
                "training_duration": 0.0 # Initialize duration to 0
            })
            print("Cleared training history and timers, added preparation status")
        except Exception as e:
            print(f"Error clearing training history: {e}")

    @staticmethod
    def inverse_transform_col(scaler, y, n_col):
        '''scaler is fitted on X containing multiple features, y corresponds to one feature, n_col is the column index of y in X. Returns the inverse transformed y.'''
        y = y.copy()
        y -= scaler.min_[n_col]
        y /= scaler.scale_[n_col]
        return y

    @staticmethod
    def detect_delimiter(line):
        # Attempt to detect common delimiters
        delimiters = [',', '\t', ';', ' ', '|']
        delimiter_counts = {}

        for delimiter in delimiters:
            count = line.count(delimiter)
            delimiter_counts[delimiter] = count

        # Select the delimiter with the highest count
        if delimiter_counts:
            return max(delimiter_counts, key=delimiter_counts.get)
        else:
            return None

    @staticmethod
    def load_data(file_path):
        """Enhanced data loading method"""
        # Create independent Spark session
        sc, spark = WebService.create_spark_session()
        print("load_data method, [Spark] Creating new Spark session")
        try:
            # Try different encodings
            encodings = ['utf-8', 'gbk', 'latin-1', 'iso-8859-1']

            for encoding in encodings:
                try:
                    # Load data and detect delimiter
                    first_line = spark.read.text(file_path).first().value
                    delimiter = WebService.detect_delimiter(first_line)

                    if delimiter is None:
                        raise ValueError("Cannot detect delimiter, please specify delimiter manually")

                    print(f"Detected delimiter: '{delimiter}', encoding: {encoding}")

                    data = spark.read.csv(file_path, header=True, inferSchema=True, sep=delimiter, encoding=encoding)

                    # Clean empty columns
                    empty_cols = [col for col in data.columns if col in ['', '_c0']]
                    if empty_cols:
                        data = data.drop(*empty_cols)

                    pandas_df = data.toPandas()

                    # Check data quality
                    if pandas_df.empty:
                        continue

                    print(f"Successfully loaded data: {pandas_df.shape}")
                    return pandas_df

                except Exception as e:
                    print(f"Failed using encoding {encoding}: {e}")
                    continue

            raise ValueError("All encoding attempts failed, cannot load data")

        except Exception as e:
            print(f"Data loading failed: {e}")
            raise
        finally:
            # Ensure Spark session is cleaned up
            if sc or spark:
                print("[Spark] Cleaning up Spark session")
                WebService.cleanup_spark_session(sc, spark)

    @rpc(String, ByteArray, _returns=String)
    def upload(self, filename, fileContent):
        # Create independent Spark session
        sc, spark = WebService.create_spark_session()
        print("upload method, [Spark] Creating new Spark session")
        try:

            # Ensure fileContent is bytes type
            print(f"Received filename: {filename}", f"Received file content type: {type(fileContent)}", fileContent)
            if isinstance(fileContent, tuple):
                # If fileContent is a tuple, try to take the first element
                fileContent = fileContent[0] # Take the first element of the tuple

            if not isinstance(fileContent, bytes):
                raise ValueError("fileContent is not a byte-like object")

                # Process based on file type
            if filename.lower().endswith('.csv'):

                try:
                    print('Processing CSV file')
                    data = fileContent.decode('utf-8') # Decode using UTF-8
                    lines = data.splitlines() # Split by lines
                    # Create an RDD
                    rdd = sc.parallelize(lines).coalesce(1) # coalesce(1) forces 1 output file
                    # Save to HDFS
                    hdfs_path = f"hdfs://{serverIP}:{serverHadoopPort}/user/{filename}"
                    rdd.saveAsTextFile(hdfs_path)
                except Exception as e:
                    print(f"Error uploading csv file: {e}")
                    traceback.print_exc()
                    return f"Failed: {str(e)}"

                return "success"

            if filename.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp')):
                print(f'Processing image file: {filename}')
                # Write binary data directly to HDFS (no need to decode as text)
                hdfs_path = f"hdfs://{serverIP}:{serverHadoopPort}/user/{filename}"
                # Use hdfs client to write binary file directly (avoid RDD text processing)
                with client.write(hdfs_path, overwrite=True) as writer:
                    writer.write(fileContent)
                return "success: Image upload completed"

            elif filename.lower().endswith('.txt'):
                print('Processing TXT file')
                print(fileContent)
                # Save file to HDFS
                sc.parallelize(fileContent.decode('utf-8').splitlines()).saveAsTextFile(
                    f"hdfs://{serverIP}:{serverHadoopPort}/user/{filename}")
                # Initialize udc as a dictionary if it hasn't been initialized
                if self.udc is None:
                    self.udc = {}
                # Store the file path in the context's udc member
                self.udc['filepath'] = f'hdfs://{serverIP}:{serverHadoopPort}/user/{filename}'

                print("File saved to HDFS:", self.udc['filepath'])
                return "success"

            elif filename.lower().endswith('.xls') or filename.lower().endswith('.xlsx'):
                print('Processing XLS file')
                # Ensure fileContent is bytes type
                excel_data = io.BytesIO(fileContent) # Convert byte data to BytesIO for Pandas to use
                df = pd.read_excel(excel_data) # Read Excel file
                # Save DataFrame as CSV to HDFS
                hdfs_path = f"hdfs://{serverIP}:{serverHadoopPort}/user/{filename.split('.')[0]}.csv" # Save as CSV format
                df.to_csv(hdfs_path, index=False) # Use pandas to save file
                return "success"
            return 'fail'

        except Py4JJavaError as e:
            if "FileAlreadyExistsException" in str(e):
                print("File already exists, please check path or delete the existing file.")
                return "fail: File directory already exists, please check path or delete the existing file."
            else:
                print(f"Other exception occurred: {e}")
                return f"fail: Other exception occurred: {e}"
        except Exception as e:
            print(f"Exception occurred: {e}")
            return f"fail: Exception occurred: {e}"
        finally:
            # Ensure Spark session is cleaned up
            if sc or spark:
                print("[Spark] Cleaning up Spark session")
                WebService.cleanup_spark_session(sc, spark)

    @rpc(String, Integer, Integer, Float, String, _returns=String)
    def start_training(self, model_type, hidden_layer_sizes, max_iter, learning_rate, filename):
        WebService.clear_training_history()
        try:
            def training_task():
                try:
                    result = 'mess'
                    # Use Spark for model training
                    file_path = f"hdfs://{serverIP}:{serverHadoopPort}{filename}"
                    print(f"Starting model training [{model_type}], using file: {file_path}")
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
                    # return f"Model training completed: {result['weights']}, accuracy: {result['accuracy']}"
                    print("Training result:", result)
                except Exception as e:
                    print(f"Error in training thread: {e}")
                    traceback.print_exc()

            # Start training thread
            thread = threading.Thread(target=training_task)
            thread.start()

            return "Training started, please check progress."
        except Exception as e:
            return f"Failed: {str(e)}"

    @rpc(Unicode(nillable=True), _returns=Array(String))
    def file_selecting(self, current_path=None):
        """
        Get all subdirectories and files under the specified path
        current_path: current path, start from root if None
        Return format: each element is "TYPE:path", TYPE is DIR (directory) or FILE (file)
        """
        if current_path is None or current_path == "":
            hdfs_dir = '/user' # Default root directory
        else:
            # Handle special cases in path (e.g., multiple slashes)
            hdfs_dir = current_path.rstrip('/') # Ensure no trailing slash

        try:
            # Get all items (files and directories) under the specified directory
            file_list = client.list(hdfs_dir)
            if not file_list:
                print(f"Path {hdfs_dir} has no content")
                return []

            items = []
            for item in file_list:
                # Correctly construct the sub-item path (avoid double slash issues)
                item_path = f"{hdfs_dir}/{item}" if hdfs_dir != '/' else f"/{item}"

                try:
                    # Check item type
                    status = client.status(item_path)
                    if status['type'] == 'DIRECTORY':
                        items.append(f"DIR:{item_path}") # Directory identifier
                    else:
                        items.append(f"FILE:{item_path}") # File identifier
                except Exception as e:
                    # If getting status fails, treat as file by default (preserve the item)
                    print(f"Cannot get status for {item_path}, treating as file: {e}")
                    items.append(f"FILE:{item_path}")

            print(f"Found content under path {hdfs_dir}: {items}")
            return items # Return list containing type and path

        except Exception as e:
            print(f"Failed to get HDFS content: {e}")
            return []

    @staticmethod
    def train_bpnn_classifier(file_path, hidden_layer_sizes, learning_rate, max_iter):
        WebService.clear_training_history() # Clear history
        try:
            WebService.set_training_phase('loading_data')
            WebService.record_training_progress(0, None, max_iter, "loading_data")
            df = WebService.load_data(file_path)
            if df.empty:
                raise ValueError("Empty dataframe, no samples loaded.")

            print(f"Data shape: {df.shape}")
            print(f"Column names: {df.columns.tolist()}")
            print(f"Data types:\n{df.dtypes}")

            # Data preprocessing - handle non-numeric columns
            df_processed = df.copy()

            # Identify and handle non-numeric columns
            non_numeric_columns = []
            for col in df_processed.columns:
                if df_processed[col].dtype == 'object':
                    non_numeric_columns.append(col)
                    try:
                        # Attempt to convert to numeric
                        df_processed[col] = pd.to_numeric(df_processed[col], errors='coerce')
                        # If many NaNs after conversion, it's categorical, use label encoding
                        if df_processed[col].isna().sum() > len(df_processed) * 0.5:
                            from sklearn.preprocessing import LabelEncoder
                            le = LabelEncoder()
                            df_processed[col] = le.fit_transform(df_processed[col].astype(str))
                    except:
                        # Use label encoding for categorical variables
                        from sklearn.preprocessing import LabelEncoder
                        le = LabelEncoder()
                        df_processed[col] = le.fit_transform(df_processed[col].astype(str))

            if non_numeric_columns:
                print(f"Processed non-numeric columns: {non_numeric_columns}")

            # Drop rows that still contain NaN
            df_processed = df_processed.dropna()
            if df_processed.empty:
                raise ValueError("Data is empty after preprocessing, please check data format.")

            print(f"Preprocessed data shape: {df_processed.shape}")

            features = df_processed.drop(df_processed.columns[-1], axis=1).values
            labels = df_processed[df_processed.columns[-1]].values

            # Ensure labels are numeric
            if labels.dtype == 'object':
                from sklearn.preprocessing import LabelEncoder
                le = LabelEncoder()
                labels = le.fit_transform(labels)

            scaler = StandardScaler()
            features = scaler.fit_transform(features)
            X_train, X_test, y_train, y_test = train_test_split(features, labels, test_size=0.2, random_state=42)

            classifier = MLPClassifier(hidden_layer_sizes=(hidden_layer_sizes,), learning_rate_init=learning_rate,
                                       max_iter=1, # Train only one epoch at a time
                                       random_state=42, verbose=False, warm_start=True # Allow incremental training
                                       )
            print("[BPNN] Data loading completed, starting training...")
            WebService.set_training_phase("training")
            # Manual iteration training
            for epoch in range(1, max_iter + 1):
                if epoch == 1:
                    classifier.fit(X_train, y_train)
                else:
                    classifier.partial_fit(X_train, y_train)
                # Calculate accuracy
                y_pred = classifier.predict(X_test)
                accuracy = accuracy_score(y_test, y_pred)

                # Record progress uniformly
                train_loss = classifier.loss_
                if hasattr(classifier, 'loss_') and classifier.loss_ < 0.01:
                    # Early termination condition
                    WebService.record_training_progress(epoch, classifier.loss_, max_iter, "completed")
                    WebService.set_training_phase("completed")
                    print("Training completed early: loss reached threshold")
                    break
                elif epoch == max_iter:
                    WebService.record_training_progress(epoch, train_loss, max_iter, "completed")
                    WebService.set_training_phase("completed")
                else:
                    WebService.record_training_progress(epoch, train_loss, max_iter, "training",
                                                        accuracy=round(accuracy, 4))
                    print(f"Epoch {epoch + 1}/{max_iter} - Loss: {train_loss:.4f}, Accuracy: {accuracy:.4f}")
                    print("Training completed normally")

            # Final evaluation
            y_pred_final = classifier.predict(X_test)
            final_accuracy = accuracy_score(y_test, y_pred_final)

            y_prob = classifier.predict_proba(X_test)
            mse = mean_squared_error(y_test, y_prob[:, 1]) # For binary classification, use probability of positive class

            print(f"Final accuracy: {final_accuracy:.4f}")
            print(f"Final MSE: {mse:.4f}")

            return {"accuracy": final_accuracy, "mse": mse, # Added MSE
                    "status": "success", "model_path": f"hdfs://{serverIP}:{serverHadoopPort}/user/bpnn_classifier_model"}

        except Exception as e:
            print(f"BPNN classifier training error: {e}")
            traceback.print_exc()
            WebService.record_training_progress(max_iter, None, max_iter, "failed", error_message=str(e))
            WebService.set_training_phase("failed")
            return {"status": "error", "message": f"Model training failed: {str(e)}"}

    @staticmethod
    def train_bpnn_regressor(file_path, hidden_layer_sizes, learning_rate, max_epoch):
        """
        Train BP neural network regression model
        :param file_path: Data file path
        :param hidden_layer_sizes: Number of neurons in hidden layer
        :param learning_rate: Learning rate
        :param max_epoch: Maximum number of iterations
        :return: Model training result
        """
        WebService.clear_training_history() # Clear history
        sc = None
        spark = None
        try:
            WebService.set_training_phase("loading_data")
            WebService.record_training_progress(0, None, max_epoch, "loading_data")

            print('file_path, hidden_layer_sizes, learning_rate, max_iter', file_path, hidden_layer_sizes,
                  learning_rate, max_epoch)

            # Create independent Spark session
            sc, spark = WebService.create_spark_session()
            print("[Spark] Creating new Spark session")

            # Handle hidden_layer_sizes type
            if isinstance(hidden_layer_sizes, int):
                hidden_layer_sizes = (hidden_layer_sizes,)
            elif isinstance(hidden_layer_sizes, list):
                hidden_layer_sizes = tuple(hidden_layer_sizes)
            print('file_path', file_path)

            # Load data from HDFS
            file_content = sc.textFile(file_path) # Read file, get RDD
            first_few_lines = file_content.take(10)

            print("=== Data file analysis ===")
            print(f"First line content: '{first_few_lines[0]}'")
            print(f"Second line content: '{first_few_lines[1]}'")

            # Analyze delimiter and number of columns
            header_line = first_few_lines[0]
            data_line = first_few_lines[1]

            # Analyze delimiter in multiple ways
            space_split_header = header_line.split()
            space_split_data = data_line.split()

            print(f"Using split() on header line yields {len(space_split_header)} columns: {space_split_header}")
            print(f"Using split() on data line yields {len(space_split_data)} columns: {space_split_data}")

            # Detect if header exists
            has_header = any(not col.replace('.', '').replace('-', '').isdigit() for col in space_split_header)
            print(f"Detected data contains header: {has_header}")

            if has_header:
                column_names = space_split_header
                print(f"Using header as column names: {column_names}")
                # Filter out header line
                data_rdd = file_content.filter(lambda line: line.strip() != header_line.strip())
            else:
                # If no header, use default column names
                actual_columns = len(space_split_data)
                column_names = [f"feature_{i}" for i in range(actual_columns - 1)] + ["target"]
                print(f"Using default column names: {column_names}")
                data_rdd = file_content

            actual_num_columns = len(column_names)
            print(f"Actual number of columns: {actual_num_columns}")

            # Create schema
            from pyspark.sql.types import StructType, StructField, DoubleType
            schema_fields = []
            for col_name in column_names:
                schema_fields.append(StructField(col_name, DoubleType(), True))

            schema = StructType(schema_fields)
            print(f"Created schema with {len(schema_fields)} fields")

            # Define data parsing function - handle multiple spaces
            def parse_line(line):
                try:
                    # Use split() to automatically handle multiple spaces
                    values = line.strip().split()

                    # Ensure data length matches schema
                    if len(values) != actual_num_columns:
                        print(f"Warning: Line column count mismatch - expected {actual_num_columns}, actual {len(values)}")
                        print(f"Line content: {line}")

                        # Truncate or pad data
                        if len(values) > actual_num_columns:
                            values = values[:actual_num_columns]
                            print(f"Truncated to {actual_num_columns} columns")
                        else:
                            # Pad missing columns with 0.0
                            values = values + [0.0] * (actual_num_columns - len(values))
                            print(f"Padded to {actual_num_columns} columns")

                    # Convert to float, handle potential conversion errors
                    float_values = []
                    for val in values:
                        try:
                            float_val = float(val)
                            float_values.append(float_val)
                        except ValueError:
                            print(f"Cannot convert to float: '{val}', using 0.0 instead")
                            float_values.append(0.0)

                    return float_values

                except Exception as e:
                    print(f"Data parsing error: {e}")
                    print(f"Problem line: {line}")
                    # Return default values
                    return [0.0] * actual_num_columns

            # Transform data
            parsed_rdd = data_rdd.map(parse_line)
            # Create DataFrame
            df = spark.createDataFrame(parsed_rdd, schema)

            print("=== Data loaded successfully ===")
            print("DataFrame Schema:")
            df.printSchema()

            print(f"Data shape: {df.count()} rows, {len(df.columns)} columns")

            print("DataFrame first 5 rows:")
            df.show(5, truncate=False)

            print("DataFrame Schema:")
            df.printSchema()

            # Convert to float
            for column in df.columns:
                df = df.withColumn(column, df[column].cast('float'))

            header = df.columns
            print("Header columns:", header)

            df = df.toPandas().astype(float)
            # Data normalization
            min_max_scaler = preprocessing.MinMaxScaler()
            df0 = min_max_scaler.fit_transform(df)
            df = pd.DataFrame(df0, columns=df.columns)

            x, y = df.iloc[:, :-1], df.iloc[:, -1]

            # Split training and test sets (80% training, 20% test)
            test_size = 0.2 # Test set proportion

            # Calculate the number of samples for the test set
            cut = int(len(df) * test_size)
            # Split training and test sets
            x_train, x_test = x.iloc[:-cut], x.iloc[-cut:]
            y_train, y_test = y.iloc[:-cut], y.iloc[-cut:]

            # Convert to NumPy arrays
            x_train, x_test = x_train.values, x_test.values
            y_train, y_test = y_train.values, y_test.values

            # Construct layers
            layers = [x_train.shape[1]] + list(hidden_layer_sizes) + [1]

            bp1 = BPNNRegression(layers)

            # Prepare training data
            train_data = [[sx.reshape(-1, 1), sy.reshape(1, 1)] for sx, sy in zip(x_train, y_train)]
            test_data = [np.reshape(sx, (-1, 1)) for sx in x_test]

            # Neural network training
            bp1.MSGD(train_data, max_epoch, len(train_data), learning_rate)
            # Final prediction and metric calculation
            y_predict = bp1.predict(test_data)
            y_pre = np.array(y_predict).reshape(-1)

            # Inverse normalization
            y_pre = WebService.inverse_transform_col(min_max_scaler, y_pre, n_col=0)
            y_test = WebService.inverse_transform_col(min_max_scaler, y_test, n_col=0)

            # Calculate evaluation metrics
            mae = mean_absolute_error(y_pre, y_test)
            mse = mean_squared_error(y_pre, y_test)
            mape = np.mean(np.abs((y_pre - y_test) / (y_test + 1e-8))) * 100 # Avoid division by zero
            r2 = metrics.r2_score(y_test, y_pre)
            # ========== Added: Calculate regression accuracy ==========
            # Method 1: Accuracy based on relative error
            relative_errors = np.abs((y_pre - y_test) / (y_test + 1e-8))

            # Define different error thresholds
            thresholds = [0.05, 0.10, 0.15, 0.20] # 5%, 10%, 15%, 20%
            accuracies = {}

            for threshold in thresholds:
                accuracy = np.mean(relative_errors <= threshold) * 100
                accuracies[f'accuracy_{int(threshold * 100)}%'] = round(accuracy, 2)
                print(f"Accuracy (relative error ≤ {threshold * 100}%): {accuracy:.2f}%")

            # Method 2: Accuracy based on absolute error (if target variable range is fixed)
            target_range = np.max(y_test) - np.min(y_test)
            absolute_thresholds = [target_range * 0.05, target_range * 0.1, target_range * 0.15]

            for i, abs_threshold in enumerate(absolute_thresholds):
                accuracy_abs = np.mean(np.abs(y_pre - y_test) <= abs_threshold) * 100
                accuracies[f'accuracy_abs_{5 * (i + 1)}%_range'] = round(accuracy_abs, 2)
                print(f"Accuracy (absolute error ≤ {abs_threshold:.2f}): {accuracy_abs:.2f}%")

            # Method 3: R² as another representation of accuracy
            r2_accuracy = max(0, r2) * 100 # R² can be negative, ensure non-negative
            accuracies['r2_based_accuracy'] = round(r2_accuracy, 2)
            print(f"R²-based accuracy: {r2_accuracy:.2f}%")

            # Plot, show performance on test set
            draw = pd.concat([pd.DataFrame(y_test), pd.DataFrame(y_pre)], axis=1)
            draw.plot(figsize=(12, 6))
            plt.legend(('real', 'predict'), loc='upper right', fontsize='15')
            plt.title("Test Data", fontsize='30')
            plt.show()

            # ========== Output all metrics ==========
            print('=== Test Set Evaluation Results ===')
            print(f'MAE: {mae:.4f}, MSE: {mse:.4f}, MAPE: {mape:.4f}%, R2 Score: {r2:.4f}')
            print('=== Regression Accuracy ===')
            for acc_name, acc_value in accuracies.items():
                print(f'{acc_name}: {acc_value}%')

            # Save final results to JSON file
            result_data = {"y_test": y_test.tolist(), "y_pre": y_pre.tolist(), "mae": mae, "mse": mse, "mape": mape,
                           "r2": r2, "accuracies": accuracies, # Added accuracy dictionary
                           "regression_metrics": {"best_accuracy": max(accuracies.values()),
                                                  "primary_accuracy": accuracies.get('accuracy_10%', 0),
                                                  # Using 10% error as primary accuracy
                                                  "r2_accuracy": r2_accuracy}}

            regression_history = 'result_regression.json'
            with open(regression_history, 'w') as f:
                print('Writing data')
                f.write(json.dumps(result_data))

            # Upload local file to HDFS, overwrite old file
            hdfs_path = f"hdfs://{serverIP}:{serverHadoopPort}/user/{regression_history}"
            hdfs_upload_path = f"/user/{regression_history}"
            # Use Hadoop API to delete existing folder

            try:
                # Check if file or directory exists
                if client.status(hdfs_upload_path):
                    print(f"Folder already exists: {hdfs_upload_path}")

                    # Delete existing folder
                    result = call(["C:\\hadoop-273\\bin\\hdfs.cmd", "dfs", "-rm", "-r", hdfs_path])

                    if result == 0: # Check delete result
                        print(f"Successfully deleted existing folder: {hdfs_path}")
                    else:
                        print(f"Error deleting folder, error code: {result}")
                else:
                    print(f"Folder does not exist: {hdfs_upload_path}")

                    # Upload new file
                sc.parallelize([json.dumps(result_data)]).saveAsTextFile(hdfs_path)
                aa = sc.textFile(hdfs_path).cache()

                print("File updated to HDFS:", hdfs_path, 'trainingHistory content:', aa.collect())

            except Exception as e:
                traceback.print_exc()
                print(f"Error during processing: {e}")

            # Construct return message, including accuracy
            primary_acc = accuracies.get('accuracy_10%', accuracies.get('r2_based_accuracy', 0))
            result_msg = (f'MAE: {mae:.4f}, MSE: {mse:.4f}, MAPE: {mape:.4f}%, R2: {r2:.4f}, '
                          f'Accuracy: {primary_acc}%')

            print(f"Training completed: {result_msg}")
            return result_msg

        except FileNotFoundError:
            print("File not found, please check path and filename.")
            traceback.print_exc()
            return "Failed: File not found"
        except Exception as e:
            print(f"Error regress: {e}")
            print('Error regress222222', traceback.format_exc())

            traceback.print_exc()
            return f"Failed: {str(e)}"
        finally:
            # Ensure Spark session is cleaned up
            if sc or spark:
                print("[Spark] Cleaning up Spark session")
                WebService.cleanup_spark_session(sc, spark)

    @staticmethod
    def train_bpnn_custom(file_path, hidden_layer_sizes, learning_rate, max_iter):
        """
        Train custom BP neural network model
        :param file_path: Data file path
        :param hidden_layer_sizes: Number of neurons in hidden layer
        :param learning_rate: Learning rate
        :param max_iter: Maximum number of iterations
        :return: Model training result
        """
        sc = None
        spark = None

        try:
            # Create independent Spark session
            sc, spark = WebService.create_spark_session()
            print("train_bpnn_custom, [Spark] Creating new Spark session")

            first_line = spark.read.text(file_path).first().value
            delimiter = WebService.detect_delimiter(first_line)
            if delimiter is None:
                raise ValueError("Cannot detect delimiter, please specify delimiter manually")
            print(f"Detected delimiter: '{delimiter}'")
            # Read file based on detected delimiter
            data = spark.read.csv(file_path, header=True, inferSchema=True, sep=delimiter, encoding='utf-8')
            # Display dataframe
            # data.show()
            # Get header
            header = data.columns
            print("Header columns:", header)

            df = data.toPandas()

            # Print data shape and content for debugging
            print("DataFrame shape:", df.shape)
            print("DataFrame head:\n", df.head())

            # Data preprocessing
            if df.empty:
                raise ValueError("Empty dataframe, no samples loaded.")
            header = df.columns

            # Data preprocessing
            features = df.drop(df.columns[-1], axis=1).values
            labels = df[df.columns[-1]].values

            # Data standardization
            scaler = StandardScaler()
            features = scaler.fit_transform(features)

            # Split training and test sets
            X_train, X_test, y_train, y_test = train_test_split(features, labels, test_size=0.2, random_state=42)

            # Create BP neural network
            if isinstance(labels[0], (int, float)): # Regression problem
                model = MLPRegressor(hidden_layer_sizes=hidden_layer_sizes, learning_rate_init=learning_rate,
                                     max_iter=max_iter, random_state=42)
            else: # Classification problem
                model = MLPClassifier(hidden_layer_sizes=hidden_layer_sizes, learning_rate_init=learning_rate,
                                      max_iter=max_iter, random_state=42)

            # Train model
            model.fit(X_train, y_train)

            # Evaluate model
            if isinstance(labels[0], (int, float)):
                y_pred = model.predict(X_test)
                mse = mean_squared_error(y_test, y_pred)
                metric = mse
            else:
                y_pred = model.predict(X_test)
                accuracy = accuracy_score(y_test, y_pred)
                metric = accuracy

            # Save model
            model_path = "hdfs://localhost:9000/user/custom_bpnn_model"
            # Here you can use joblib or pickle to save the model to HDFS
            # e.g., joblib.dump(model, model_path)

            return {"message": "Model training completed", "metric": metric, "model_path": model_path}

        except Exception as e:
            return {"message": f"Model training failed: {str(e)}"}
        finally:
            # Ensure Spark session is cleaned up
            if sc or spark:
                print("[Spark] Cleaning up Spark session")
                WebService.cleanup_spark_session(sc, spark)

    @staticmethod
    def train_cnn_image_classifier(hdfs_root_path, hidden_layer_sizes, learning_rate, max_epoch):
        """ CNN image classification training """

        WebService.clear_training_history() # Clear history
        num_classes = 24
        size_x, size_y = 128, 128
        # image_size = (128, 128)
        sc = None
        spark = None
        try:
            # Create independent Spark session
            sc, spark = WebService.create_spark_session()
            print("train_cnn_image_classifier method, [Spark] Creating new Spark session")

            # 1. Start data loading timing
            WebService.set_training_phase("loading_data")
            WebService.record_training_progress(0, None, max_epoch, "loading_data")

            print("[CNN] Setting training phase: data loading")
            # -------------------------- 1. Path Configuration --------------------------
            hdfs_paths = {"train_label": f"{hdfs_root_path.rstrip('/')}/train_label.txt",
                          "test_label": f"{hdfs_root_path.rstrip('/')}/val_label.txt",
                          "img_dir": f"{hdfs_root_path.rstrip('/')}/24classify_img"}
            print(f"[CNN] HDFS path configuration completed: {hdfs_paths}")

            # -------------------------- 2. Dataset Label Extraction --------------------------
            print("[CNN] Extracting training set label data...")

            def take_label(label_hdfs_path, dataset_name="Training Set"):
                """Data label extractor"""
                # Load data from HDFS
                label_df = sc.textFile(label_hdfs_path) # Read file, get RDD
                if label_df is None:
                    print(f"Error: Cannot load label file {label_hdfs_path}")
                    return None, 0, 0
                label_data = label_df.collect()
                total_files = len(label_data)
                print(f"Data label extractor: Loaded {len(label_data)} labels")

                if total_files == 0:
                    print(f"Warning: Label file {label_hdfs_path} is empty")
                    return None, 0, 0

                print(f"[Data label extractor] Using {len(label_data)} samples")
                print('Extracted dataset label data (first five lines):', label_data[:5], type(label_data))

                random.shuffle(label_data)
                label_set, label_img, label_img_label = [], [], []
                # Periodically update progress
                update_interval = max(1, total_files // 10) # Update progress every 10%

                for i, line in enumerate(label_data):
                    line = list(map(str, line.split(' ')))
                    label_img_name = line[0]
                    img_path = os.path.join(hdfs_paths["img_dir"], label_img_name)
                    image_rdd = sc.binaryFiles(img_path)
                    print(f'Reading file: {img_path}')
                    image_data = image_rdd.map(WebService.process_image).collect()[0]

                    label_set.append(label_img_name)
                    label_img.append(image_data)
                    label_img_label.append(line[1].strip('\n'))

                    # Periodically update data loading progress
                    if i % update_interval == 0 or i == total_files - 1:
                        progress_percent = (i + 1) / total_files * 100

                        print(f"[Data loading] {dataset_name}: {progress_percent:.1f}% ({i + 1}/{total_files})")

                label_img = np.array(label_img).astype('float32') / 255.0
                label_img_label = to_categorical(np.array(label_img_label), num_classes=num_classes)

                return label_set, label_img, label_img_label, total_files

            print("[CNN] Batch loading training data...")
            # Load training and test sets, update progress
            train_set, train_img, train_label, train_total = take_label(hdfs_paths["train_label"], "Training Set")
            test_set, test_img, test_label, test_total = take_label(hdfs_paths["test_label"], "Test Set")

            print("[CNN] Dataset loading completed, starting model training...")
            train_datagen = ImageDataGenerator(rotation_range=30, width_shift_range=0.2, height_shift_range=0.2,
                                               shear_range=0.2, zoom_range=0.2, horizontal_flip=True,
                                               fill_mode='nearest')

            train_flow = train_datagen.flow(train_img, train_label, batch_size=80)
            model = Sequential()
            model.add(Conv2D(32, (3, 3), activation='relu', input_shape=(size_x, size_y, 3)))
            model.add(MaxPooling2D(pool_size=(2, 2)))
            model.add(Conv2D(64, (3, 3), activation='relu')) # 13 : 78不如12 ： 64
            model.add(MaxPooling2D(pool_size=(2, 2)))
            model.add(Flatten())
            model.add(Dense(128, activation='relu'))
            model.add(Dense(num_classes, activation='softmax')) # Total number of classes, here 24 classes

            adam = Adam(learning_rate=learning_rate)

            model.compile(loss='categorical_crossentropy', optimizer=adam, metrics=['accuracy'])

            class CNNTrainingCallback(tf.keras.callbacks.Callback):
                def __init__(self, max_epochs):
                    super().__init__()
                    self.max_epochs = max_epochs
                    print("[Callback] Callback initialization completed")

                def on_train_begin(self, logs=None):
                    print("[Callback] Training officially started!")
                    WebService.set_training_phase("training")
                    WebService.record_training_progress(0, None, self.max_epochs, "training")

                def on_epoch_begin(self, epoch, logs=None):
                    print(f"[Callback] Epoch {epoch + 1} started")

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
                        print(f"[Callback] Epoch {current_epoch} ended - loss: {loss:.4f}, accuracy: {accuracy:.4f}")
                        WebService.record_training_progress(current_epoch, loss, self.max_epochs, "training",
                                                            accuracy=round(accuracy, 4), val_loss=val_loss,
                                                            val_accuracy=val_accuracy)
                def on_train_end(self, logs=None):
                    print("[FixedCallback] Training completed!")

            callbacks = [CNNTrainingCallback(max_epoch)]
            hist = model.fit(train_flow, batch_size=120, epochs=max_epoch, verbose=1,
                             validation_data=(test_img, test_label), callbacks=callbacks, )

        except Exception as e:
            error_msg = f"CNN training failed: {str(e)}"
            print(error_msg)
            import traceback
            traceback.print_exc()
            WebService.record_training_progress(max_epoch, None, max_epoch, "failed", error_message=str(e))
            WebService.set_training_phase("failed")
            return {"status": "failed", "error": error_msg}
        finally:
            # Ensure Spark session is cleaned up
            if sc or spark:
                print("[Spark] Cleaning up Spark session")
                WebService.cleanup_spark_session(sc, spark)

    @staticmethod
    def process_image(file_data):
        file_path, binary_content = file_data
        # binary_content is already a byte array
        image_array = np.frombuffer(binary_content, dtype=np.uint8)
        img = cv.imdecode(image_array, cv.IMREAD_COLOR)
        if img is not None:
            img = cv.resize(img, (128, 128))
        return img


def sigmoid(x):
    '''
    Activation function
    '''
    return 1.0 / (1.0 + np.exp(-x))


def sigmoid_prime(x):
    return sigmoid(x) * (1 - sigmoid(x))


class BPNNRegression:
    '''
    The difference between neural network regression and classification is:
    1. The output layer no longer needs to go through an activation function
    2. The calculation of w and b updates for the output layer is changed accordingly
    '''

    def __init__(self, sizes):

        # Neural network structure
        self.tmp_udc = {}
        self.num_layers = len(sizes)
        self.sizes = sizes

        # Initialize biases, generate a biase value (0-1) for each node in every layer except the input layer
        self.biases = [np.random.randn(n, 1) for n in sizes[1:]]
        # Randomly generate weight values (0-1) for each neuron connection
        self.weights = [np.random.randn(r, c) for c, r in zip(sizes[:-1], sizes[1:])]

    def feed_forward(self, a):
        '''
        Forward propagation to calculate the value of output neurons
        '''
        for i, b, w in zip(range(len(self.biases)), self.biases, self.weights):
            # Output neuron does not need activation function
            if i == len(self.biases) - 1:
                a = np.dot(w, a) + b
                break
            a = sigmoid(np.dot(w, a) + b)
        return a

    def MSGD(self, training_data, max_epoch, mini_batch_size, eta, error=0.01):
        '''
        Mini-batch stochastic gradient descent
        '''
        n = len(training_data)
        # Used to store the error for each epoch
        print("[BPNN_Regression] Data loading completed, starting training...")
        WebService.set_training_phase("training")
        final_error = None
        for epoch in range(1, max_epoch + 1):
            try:
                # Randomly shuffle the training set order
                random.shuffle(training_data)
                # Divide into sub-training sets based on mini-batch size
                mini_batchs = [training_data[k:k + mini_batch_size] for k in range(0, n, mini_batch_size)]
                # Use each mini-batch training set to update w and b
                for mini_batch in mini_batchs:
                    self.update_WB_by_mini_batch(mini_batch, eta)

                # Result after one iteration
                final_error = self.evaluate(training_data)
                print("[MSGD]Epoch {0} Error {1}".format(epoch, final_error))

                if final_error < error:
                    # Mark completed on early termination
                    WebService.record_training_progress(epoch, final_error, max_epoch, "completed")
                    WebService.set_training_phase("completed")
                    print("Training completed early: error reached threshold")
                    break
                if epoch != max_epoch:
                    WebService.record_training_progress(epoch, final_error, max_epoch, "training")
                    print("[MSGD]Training Epoch {0} Error {1}".format(epoch, final_error))

                else:
                    WebService.record_training_progress(epoch, final_error, max_epoch, "completed")
                    WebService.set_training_phase("completed")
                    print("Training completed normally")

            except Exception as e:
                print(f"Error during Epoch {epoch} training: {e}")
                WebService.record_training_progress(epoch, None, max_epoch, "failed", error_message=str(e))
                WebService.set_training_phase("failed")
                break

        return final_error

    def update_WB_by_mini_batch(self, mini_batch, eta):
        '''
        Update w and b using a mini-batch training set
        mini_batch: Mini-batch training set
        eta: Learning rate
        '''
        # Create matrices to store the accumulated bias and weight partial derivatives for the mini-batch,
        # same shape as biases and weights, initialized to 0
        batch_par_b = [np.zeros(b.shape) for b in self.biases]
        batch_par_w = [np.zeros(w.shape) for w in self.weights]

        for x, y in mini_batch:
            # Calculate the partial derivatives of w and b for each sample in the mini-batch based on input x, output y
            delta_b, delta_w = self.back_propagation(x, y)
            # Accumulate partial derivatives delta_b, delta_w
            batch_par_b = [bb + dbb for bb, dbb in zip(batch_par_b, delta_b)]
            batch_par_w = [bw + dbw for bw, dbw in zip(batch_par_w, delta_w)]
        # Update b, w based on the accumulated partial derivatives delta_b, delta_w
        # Since using mini-batch, eta needs to be divided by the mini-batch size
        self.weights = [w - (eta / len(mini_batch)) * dw for w, dw in zip(self.weights, batch_par_w)]
        self.biases = [b - (eta / len(mini_batch)) * db for b, db in zip(self.biases, batch_par_b)]

    def back_propagation(self, x, y):
        '''
        Use the error backpropagation algorithm to solve for the update amounts of w and b for each sample
        x: Input neuron, row vector
        y: Output neuron, row vector

        '''
        delta_b = [np.zeros(b.shape) for b in self.biases]
        delta_w = [np.zeros(w.shape) for w in self.weights]

        # Forward propagation, get the value of output neurons
        a = x # Neuron output value
        # Store each neuron output
        activations = [x]
        # Store the input values of neurons processed by the sigmoid function, excluding input neurons
        zs = []
        for b, w in zip(self.biases, self.weights):
            z = np.dot(w, a) + b
            zs.append(z)
            a = sigmoid(z) # Output neuron
            activations.append(a)
        # -------------
        activations[-1] = zs[-1] # Change neuron output result
        # -------------
        # Solve for the output layer δ
        # Different from classification problems, Delta calculation does not need to multiply by the derivative of the neuron input
        # delta = self.cost_function(activations[-1], y) * sigmoid_prime(zs[-1])
        delta = self.cost_function(activations[-1], y) # After change
        # -------------
        delta_b[-1] = delta
        delta_w[-1] = np.dot(delta, activations[-2].T)
        for lev in range(2, self.num_layers):
            # Update starting from the second last layer, hence using -lev
            # Calculate δ for layer l using δ from layer l+1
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
        Loss function
        '''
        return (output_a - y)

    pass