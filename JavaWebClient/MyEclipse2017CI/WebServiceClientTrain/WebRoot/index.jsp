<%@ page language="java"
         import="java.util.*, java.io.*, java.math.BigInteger, java.math.BigDecimal"
         pageEncoding="utf-8" %>
<%@ page import="java.net.URLEncoder" %>
<%@ page import="com.tmri.tfc.webservice.*" %>

<%
    String path = request.getContextPath();
    String basePath = request.getScheme() + "://" + request.getServerName() + ":" + request.getServerPort()
            + path + "/";
%>
<%@ page isELIgnored="true" %>

<!DOCTYPE HTML>
<html>
<head>
    <base href="<%=basePath%>">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta charset="UTF-8">
    <title>AI模型处理平台</title>
    <meta name="pragma" content="no-cache">
    <meta name="cache-control" content="no-cache">
    <meta name="expires" content="0">
    <meta name="keywords" content="AI,模型训练,数据可视化">
    <meta name="description" content="AI模型处理平台">

    <!-- 引入CSS -->
    <link rel="stylesheet" type="text/css" href="css/main.css">

    <!-- 引入JS库 -->
    <script src="js/jquery-3.2.1.min.js"></script>
    <script src="js/echarts.min.js"></script>
</head>

<body>
<!-- 页面标题 -->
<div class="page-header">
    <h1>AI模型处理平台</h1>
</div>

<!-- 单文件上传区域 -->
<div class="upload-container">
    <div class="form-group">
        <h3 class="section-title">上传单个文件</h3>
        <form action="upload.jsp" method="post" enctype="multipart/form-data" onsubmit="return checkUpload()">
            <input type="file" name="uploadFile" id="uploadFile"
                   accept=".jpg,.png,.txt,.csv,.xls">
            <button type="submit" class="upload-btn">上传文件</button>
        </form>
    </div>
</div>

<!-- 模型训练参数区域 -->
<div class="model-container">
    <form onsubmit="return false;">
        <div class="form-group">
            <h3 class="section-title">设置训练参数</h3>
            <label class="param-label">隐藏层神经元数量:
                <input type="number" id="hidden_layer_sizes" value="3" class="form-control" min="1">
            </label>

            <label class="param-label">最大迭代次数:
                <input type="number" id="max_iter" value="32" class="form-control" min="1">
            </label>

            <label class="param-label">学习率:
                <input type="number" id="learningRate" step="0.001" value="0.01" class="form-control" min="0.001"
                       max="1">
            </label>
        </div>

        <div class="form-group">
            <label for="modelType" class="param-label">处理模型：</label>
            <select id="modelType" class="model-select">
                <option value="train_cnn_img_classifier">CNN神经网络分类模型</option>
                <option value="train_yolov8_img_classifier">YOLOV8预加载图像分类模型</option>
                <option value="train_bpnn_classifier">BP神经网络分类模型</option>
                <option value="train_bpnn_regressor">BP神经网络回归模型</option>
                <option value="custom">自定义 BP神经网络模型</option>
            </select>

            <!-- 文件选择器容器 -->
            <div class="file-selector-container">
                <h3 class="section-title">选择数据目录或文件</h3>
                <div class="training-breadcrumb"></div>
                <div class="training-selection-info"></div>
                <div id="trainingDirectoryContainer" class="directory-container"></div>
                <input type="hidden" id="selectedDataPath" name="selectedDataPath">
                <div class="path-bar">
                    当前路径: <span id="currentPathValue">根目录 /user</span>
                    <button onclick="navigateToParent()" class="parent-btn">返回上级</button>
                </div>
            </div>

            <button class="model-btn" onclick="startTraining()">🚀开始训练</button>
        </div>
    </form>
</div>

<!-- 数据加载进度区域 -->
<div id="dataLoadingSection">
    <div class="status-line">
        数据加载状态: <span id="dataLoadingStatus">准备中...</span>
    </div>
    <div class="progress-bar">
        <div id="dataLoadingProgressBar" class="progress"
             style="height: 100%; width: 0%; background: #17a2b8;"></div>
    </div>
    <div id="dataLoadingProgressText" class="progress-text">数据加载进度: 0%</div>
    <div class="status-line">数据加载时长: <span id="dataLoadingTime">0.0000</span>秒</div>
    <div class="status-line">当前数据集: <span id="currentDataset">-</span></div>
    <div class="status-line">已加载文件: <span id="loadedFiles">0</span>/<span id="totalFiles">0</span></div>
</div>

<!-- 训练进度区域 -->
<div id="trainingSection" style="display: none;">
    <div class="status-line">
        训练状态: <span id="trainingStatus">准备中...</span>
    </div>
    <div class="progress-bar">
        <div id="trainingProgressBar" class="progress"
             style="height: 100%; width: 0%; background: #28a745;"></div>
    </div>
    <div id="trainingProgressText" class="progress-text">训练进度: 0%</div>
    <div class="status-line">训练时长: <span id="trainingTime">0.0000</span>秒</div>
    <div class="status-line">当前Epoch: <span id="currentEpoch">0</span>/<span id="maxEpochs">0</span></div>
    <div class="status-line">当前误差: <span id="currentError">0.0000</span></div>

    <!-- 训练时间信息面板 -->
    <div id="trainingTimeInfo">
        <div>数据加载耗时: <span id="dataLoadingTimeDisplay">0.00</span> 秒</div>
        <div>模型训练耗时: <span id="trainingTimeDisplay">0.00</span> 秒</div>
        <div>总耗时: <span id="totalTimeDisplay">0.00</span> 秒</div>
    </div>
</div>

<!-- 训练结果区域 -->
<div class="model-container">
    <h3 class="section-title">训练结果 - 时间误差曲线</h3>
    <div id="progressContainer" class="progress-container"></div>
    <div id="trainingChart"></div>
</div>

<!-- 引入自定义JS（放在body底部） -->
<script src="js/main.js"></script>
</body>
</html>
