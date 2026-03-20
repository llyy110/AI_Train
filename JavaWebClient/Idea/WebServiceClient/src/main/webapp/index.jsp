<%--
  Created by IntelliJ IDEA.
  User: 35472
  Date: 2026/1/20
  Time: 19:20
  To change this template use File | Settings | File Templates.
--%>
<%@ page contentType="text/html;charset=UTF-8"
         language="java"
         import="java.util.*,
                 java.io.*,
                 java.math.BigInteger,
                 java.math.BigDecimal"
         pageEncoding="utf-8" %>
<%@ page import="java.net.URLEncoder" %>
<%@ page import="com.tmri.tfc.webservice.*" %>

<%
    String path = request.getContextPath();
    String basePath = request.getScheme() +
            "://" + request.getServerName() +
            ":" + request.getServerPort() + path + "/";
%>
<%@ page isELIgnored="true" %>
<!DOCTYPE HTML>

<html>
<head>
    <base href="<%=basePath%>">
    <meta charset="UTF-8">
    <title>AI模型处理平台</title>
    <meta name="pragma" content="no-cache">
    <meta name="cache-control" content="no-cache">
    <meta name="expires" content="0">
    <meta name="keywords" content="AI,模型训练,数据可视化">
    <meta name="description" content="AI模型处理平台">
    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script src="js/echarts.min.js"></script>
    <script src="js/main.js"></script>
    <link rel="stylesheet" type="text/css" href="css/main.css">
</head>
<body>
<div style="text-align: center;">
    <h1 style="color: #a52438;">AI模型处理平台</h1>
</div>
<%--单文件上传--%>
<div class="upload-container">
    <div class="form-group">
        <h3 style="color: #dd6497;text-align: center;">上传文件</h3>
        <form style="text-align: center;" action="upload.jsp" method="post" enctype="multipart/form-data">
            <input type="file" name="uploadFile" id="uploadFile" accept=".jpg,.png,.txt,.csv,.xls">
            <button type="submit" class="upload-btn">上传文件</button>
        </form>
    </div>
</div>

<!-- 模型训练参数区域 -->
<div class="model-container">
    <form onsubmit="return false;">
        <div>
            <h3 style="color: #dd6497;">设置训练参数</h3>
            <label>隐藏层神经元数量:
                <input type="number" id="hidden_layer_sizes" value="3" class="form-control">
            </label><br> <br>
            <label>最大迭代次数:
                <input type="number" id="max_iter" value="32" class="form-control">
            </label><br> <br>
            <label>学 习 率:
                <input type="number" id="learningRate" step="0.001" value="0.01" class="form-control">
            </label><br> <br>
        </div>
        <div>
            <label for="modelType">处理模型：</label>
            <select id="modelType" class="model-select">
                <option value="train_cnn_img_classifier">CNN神经网络分类模型</option>
                <option value="train_yolov8_img_classifier">YOLOV8预加载图像分类模型</option>
                <option value="train_bpnn_classifier">BP神经网络分类模型</option>
                <option value="train_bpnn_regressor">BP神经网络回归模型</option>
                <option value="custom">自定义 BP神经网络模型</option>
            </select>
            <div class="file-selector-container">
                <h3>选择数据目录或文件</h3>
                <div id="trainingBreadcrumb" class="training-breadcrumb"></div>
                <div id="trainingSelectionInfo" class="training-selection-info"></div>
                <div id="trainingDirectoryContainer" class="directory-container"></div>
                <input type="hidden" id="selectedDataPath" name="selectedDataPath">
                <div class="path-bar" id="currentPathDisplay">当前路径:
                    <span id="currentPathValue">根目录 /user</span>
                    <button onclick="navigateToParent()" class="parent-btn">返回上级</button>
                </div>
            </div>
            <button class="model-btn" onclick="startTraining()">🚀开始训练</button>
        </div>
    </form>
</div>
<!-- 数据加载进度区域 -->
<div id="dataLoadingSection">
    <div>
        数据加载状态: <span id="dataLoadingStatus">准备中...</span>
    </div>
    <div class="progress-bar" style="height: 20px; margin: 10px 0;">
        <div id="dataLoadingProgressBar" class="progress"
             style="height: 100%; width: 0%; background: #17a2b8;">

        </div>
    </div>
    <div id="dataLoadingProgressText" class="progress-text">数据加载进度:0%</div>
    <div>
        数据加载时长: <span id="dataLoadingTime">0.00</span>秒
    </div>
    <div>
        当前数据集: <span id="currentDataset">-</span>
    </div>
    <div>
        已加载文件: <span id="loadedFiles">0</span>/<span id="totalFiles">0</span>
    </div>
</div>

<!-- 训练进度区域 -->
<div id="trainingSection" style="display: none;">
    <div>
        训练状态: <span id="trainingStatus">准备中...</span>
    </div>
    <div class="progress-bar" style="height: 20px; margin: 10px 0;">
        <div id="trainingProgressBar" class="progress" style="height: 100%; width: 0%; background: #28a745;">

        </div>
    </div>
    <div id="trainingProgressText" class="progress-text">训练进度: 0%</div>
    <div>
        训练时长: <span id="trainingTime">0.00</span>秒
    </div>
    <div>
        当前Epoch: <span id="currentEpoch">0</span>/<span id="maxEpochs">0</span>
    </div>
</div>


<!-- 训练结果区域 -->
<div class="model-container">
    <h3 style="color: #dd6497;">训练结果</h3>
    <div id="chartStatus" style="text-align: center; color: #666; margin-bottom: 10px;">
        图表状态: <span id="chartStatusText">初始化中...</span>
    </div>
    <div id="trainingChart"
         style="width: 800px; height: 400px; margin: 20px auto; border: 1px solid #ddd;">
    </div>
    <div id="chartDataInfo" style="text-align: center; color: #888; font-size: 12px;">
        数据点: <span id="dataPointCount">0</span> |
        最新Epoch: <span id="latestEpoch">0</span> |
        最新Error: <span id="latestError">0.000</span>
    </div>
</div>
</body>
</html>
