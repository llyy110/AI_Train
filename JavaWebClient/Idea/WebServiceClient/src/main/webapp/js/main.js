// ==================== 训练计时器系统 ====================
// 计时器相关变量
let dataLoadingTimer = null;
let trainingTimer = null;
let dataLoadingSeconds = 0;
let trainingSeconds = 0;
let currentPhase = 'not_started';
let phaseCheckInterval = null;
let trainingChart = null;
let currentTrainingPath = '/user';
let selectedTrainingPath = '';
let chartInitialized = false;

// 训练阶段常量
const TRAINING_PHASES = {
    NOT_STARTED: 'not_started',
    LOADING_DATA: 'loading_data',
    TRAINING: 'training',
    COMPLETED: 'completed',
    FAILED: 'failed'
};

// ==================== 图表管理 ====================
function initializeChart() {
    try {
        const chartElement = document.getElementById('trainingChart');
        if (!chartElement) {
            console.error("图表容器未找到");
            return false;
        }

        // 确保echarts已加载
        if (typeof echarts === 'undefined') {
            console.error("ECharts未加载");
            return false;
        }

        // 如果图表已存在，先销毁
        if (trainingChart) {
            try {
                trainingChart.dispose();
            } catch (e) {
                console.warn("销毁旧图表时出错:", e);
            }
        }

        // 初始化图表
        trainingChart = echarts.init(chartElement);

        const option = {
            title: {
                text: '训练误差曲线',
                left: 'center'
            },
            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'cross'
                }
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '3%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                name: 'Epoch',
                nameLocation: 'middle',
                nameGap: 30,
                data: []
            },
            yAxis: {
                type: 'value',
                name: 'Error',
                nameLocation: 'middle',
                nameGap: 40
            },
            series: [{
                name: '训练误差',
                type: 'line',
                data: [],
                smooth: true,
                symbol: 'circle',
                symbolSize: 6,
                itemStyle: {
                    color: '#5470c6'
                },
                lineStyle: {
                    color: '#5470c6',
                    width: 2
                }
            }]
        };

        trainingChart.setOption(option);
        chartInitialized = true;

        console.log("图表初始化成功");

        // 窗口大小变化时重绘图表
        window.addEventListener('resize', function () {
            if (trainingChart) {
                trainingChart.resize();
            }
        });

        return true;
    } catch (error) {
        console.error("图表初始化失败:", error);
        chartInitialized = false;
        return false;
    }
}

function checkChartReady() {
    if (!chartInitialized) {
        console.log("图表未初始化，正在初始化...");
        return initializeChart();
    }

    if (!trainingChart) {
        console.log("图表实例不存在，正在初始化...");
        return initializeChart();
    }

    try {
        // 简单检查图表是否有效
        trainingChart.getOption();
        return true;
    } catch (error) {
        console.warn("图表状态异常，重新初始化...", error);
        return initializeChart();
    }
}

function resetTrainingChart() {
    console.log("开始重置图表...");

    // 先确保图表已准备好
    if (!checkChartReady()) {
        console.warn("图表初始化失败，跳过重置");
        return false;
    }

    try {
        // 安全的图表重置
        trainingChart.setOption({
            xAxis: {
                data: []
            },
            yAxis: {},
            series: [{
                data: [],
                type: 'line',
                smooth: true
            }]
        }, true); // true表示完全替换

        console.log("图表重置成功");
        return true;
    } catch (error) {
        console.error("重置图表失败:", error);

        // 如果重置失败，尝试完全重新初始化
        try {
            chartInitialized = false;
            trainingChart = null;
            if (initializeChart()) {
                console.log("图表重新初始化成功");
                return true;
            }
        } catch (e) {
            console.error("图表重新初始化也失败:", e);
        }
        return false;
    }
}

// ==================== 核心训练函数 ====================
function startTraining() {
    const dataPath = document.getElementById("selectedDataPath").value;
    if (!dataPath) {
        alert("请选择一个数据目录或文件");
        return;
    }

    const modelType = document.getElementById("modelType").value;
    const hiddenLayerSizes = parseInt(document.getElementById("hidden_layer_sizes").value);
    const maxIter = parseInt(document.getElementById("max_iter").value);
    const learningRate = parseFloat(document.getElementById("learningRate").value);

    const params = [
        "modelType=" + encodeURIComponent(modelType),
        "hiddenLayerSizes=" + hiddenLayerSizes,
        "maxIter=" + maxIter,
        "learningRate=" + learningRate,
        "dataPath=" + encodeURIComponent(dataPath)
    ].join("&");

    localStorage.setItem('maxIter', maxIter);

    console.log("开始训练前检查图表状态...");

    // 强制重置图表并添加调试
    setTimeout(() => {
        try {
            if (resetTrainingChart()) {
                console.log("图表重置成功，准备接收数据");

                // 添加一个测试数据点，确保图表能显示
                setTimeout(() => {
                    try {
                        if (trainingChart) {
                            trainingChart.setOption({
                                xAxis: {
                                    data: [1, 2, 3]
                                },
                                series: [{
                                    data: [0.5, 0.3, 0.2]
                                }]
                            });
                            console.log("测试数据已添加到图表");
                        }
                    } catch (e) {
                        console.warn("添加测试数据失败:", e);
                    }
                }, 500);
            }
        } catch (chartError) {
            console.warn("图表重置失败:", chartError);
        }
    }, 200);

    // 初始化计时器和监控
    initializeTimers();
    startPhaseMonitoring();

    fetch("modelTraining.jsp?" + params)
        .then(response => response.text())
        .then(result => {
            alert("训练已开始");
            // 开始进度更新
            setInterval(updateData, 1000);
        })
        .catch(error => {
            console.error("训练启动失败: ", error);
            alert("训练启动失败: " + error);
            stopAllTimers();
            stopPhaseMonitoring();
        });


}

// ==================== 计时器管理 ====================
function initializeTimers() {
    stopAllTimers();
    dataLoadingSeconds = 0;
    trainingSeconds = 0;
    currentPhase = TRAINING_PHASES.NOT_STARTED;
    updateTimerDisplay();
}

function startDataLoadingTimer() {
    stopAllTimers();
    dataLoadingSeconds = 0;
    currentPhase = TRAINING_PHASES.LOADING_DATA;

    updateTimerDisplay();
    dataLoadingTimer = setInterval(() => {
        dataLoadingSeconds += 0.1;
        updateTimerDisplay();
    }, 100);
}

function stopDataLoadingTimer() {
    if (dataLoadingTimer) {
        clearInterval(dataLoadingTimer);
        dataLoadingTimer = null;
        $('#dataLoadingTime').text(dataLoadingSeconds.toFixed(2));
    }
}

function startTrainingTimer() {
    trainingSeconds = 0;
    currentPhase = TRAINING_PHASES.TRAINING;

    updateTimerDisplay();
    trainingTimer = setInterval(() => {
        trainingSeconds += 0.1;
        updateTimerDisplay();
    }, 100);
}

function stopTrainingTimer() {
    if (trainingTimer) {
        clearInterval(trainingTimer);
        trainingTimer = null;
        $('#trainingTime').text(trainingSeconds.toFixed(2));
    }
}

function stopAllTimers() {
    stopDataLoadingTimer();
    stopTrainingTimer();
    if (phaseCheckInterval) {
        clearInterval(phaseCheckInterval);
        phaseCheckInterval = null;
    }
}

function updateTimerDisplay() {
    if (currentPhase === TRAINING_PHASES.LOADING_DATA && dataLoadingTimer) {
        $('#dataLoadingTime').text(dataLoadingSeconds.toFixed(2));
    } else if (currentPhase === TRAINING_PHASES.TRAINING && trainingTimer) {
        $('#trainingTime').text(trainingSeconds.toFixed(2));
    }
    updatePhaseDisplay();
}

function updatePhaseDisplay() {
    let statusText = '准备中...';
    let dataLoadingStatus = '准备中...';

    switch (currentPhase) {
        case TRAINING_PHASES.NOT_STARTED:
            statusText = '等待开始...';
            dataLoadingStatus = '等待开始';
            $('#dataLoadingSection').hide();
            $('#trainingSection').hide();
            break;
        case TRAINING_PHASES.LOADING_DATA:
            statusText = '数据加载中...';
            dataLoadingStatus = '数据加载中';
            $('#dataLoadingSection').show();
            $('#trainingSection').hide();
            break;
        case TRAINING_PHASES.TRAINING:
            statusText = '训练中...';
            dataLoadingStatus = '数据加载完成';
            $('#dataLoadingSection').show();
            $('#trainingSection').show();
            break;
        case TRAINING_PHASES.COMPLETED:
            statusText = '训练完成';
            dataLoadingStatus = '数据加载完成';
            $('#dataLoadingSection').show();
            $('#trainingSection').show();
            break;
        case TRAINING_PHASES.FAILED:
            statusText = '训练失败';
            dataLoadingStatus = '数据加载完成';
            $('#dataLoadingSection').show();
            $('#trainingSection').show();
            break;
    }

    $('#trainingStatus').text(statusText);
    $('#dataLoadingStatus').text(dataLoadingStatus);
}

// ==================== 阶段监控 ====================
function checkTrainingPhase() {
    $.ajax({
        url: 'getTrainingPhase.jsp',
        dataType: 'json',
        success: function (response) {
            if (response.phase && response.phase !== currentPhase) {
                handlePhaseChange(response.phase);
            } else if (response.phase === currentPhase &&
                (response.phase === TRAINING_PHASES.COMPLETED ||
                    response.phase === TRAINING_PHASES.FAILED)) {
                stopAllTimers();
                stopPhaseMonitoring();
            }
        },
        error: function (xhr, status, error) {
            console.error("获取训练阶段失败: " + error);
        }
    });
}

function handlePhaseChange(newPhase) {
    const oldPhase = currentPhase;

    // 状态字符串映射
    const phaseMap = {
        'loading_data': TRAINING_PHASES.LOADING_DATA,
        'training': TRAINING_PHASES.TRAINING,
        'training_started': TRAINING_PHASES.TRAINING,
        'completed': TRAINING_PHASES.COMPLETED,
        'failed': TRAINING_PHASES.FAILED,
        'not_started': TRAINING_PHASES.NOT_STARTED
    };

    currentPhase = phaseMap[newPhase] || newPhase;

    switch (currentPhase) {
        case TRAINING_PHASES.LOADING_DATA:
            if (oldPhase === TRAINING_PHASES.NOT_STARTED) {
                startDataLoadingTimer();
            }
            break;
        case TRAINING_PHASES.TRAINING:
            if (oldPhase === TRAINING_PHASES.LOADING_DATA) {
                stopDataLoadingTimer();
                startTrainingTimer();
                $('#dataLoadingSection').hide();
                $('#trainingSection').show();
            }
            break;
        case TRAINING_PHASES.COMPLETED:
            handleTrainingCompletion();
            break;
        case TRAINING_PHASES.FAILED:
            stopAllTimers();
            stopPhaseMonitoring();
            showTrainingFailedMessage();
            break;
    }

    updatePhaseDisplay();
}

function startPhaseMonitoring() {
    phaseCheckInterval = setInterval(checkTrainingPhase, 2000);
}

function stopPhaseMonitoring() {
    if (phaseCheckInterval) {
        clearInterval(phaseCheckInterval);
        phaseCheckInterval = null;
    }
}

// ==================== 训练完成处理 ====================
function handleTrainingCompletion() {
    stopAllTimers();
    stopPhaseMonitoring();
    showTrainingCompleteMessage();
    $('#trainingStatus').text('训练完成').css('color', '#28a745');
    $('#trainingProgressBar').css('background', '#28a745');
}

function showTrainingCompleteMessage() {
    const trainingTime = $('#trainingTime').text();
    const dataLoadingTime = $('#dataLoadingTime').text();
    const currentEpoch = $('#currentEpoch').text();
    const maxEpochs = $('#maxEpochs').text();

    const completeMessage = `
        <div id="trainingCompleteAlert" style="
            margin: 20px 0;
            padding: 15px;
            background: linear-gradient(135deg, #d4edda, #c3e6cb);
            border: 2px solid #28a745;
            border-radius: 8px;
            color: #155724;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        ">
            <div style="display: flex; align-items: center; justify-content: space-between;">
                <div style="flex: 1;">
                    <h4 style="margin: 0 0 10px 0; color: #155724; display: flex; align-items: center;">
                        <span style="font-size: 24px; margin-right: 10px;">🎉</span>
                        训练完成！
                    </h4>
                    <div style="font-size: 14px; line-height: 1.6;">
                        <div><strong>训练统计:</strong></div>
                        <div>• 数据加载耗时: <span style="color: #007bff; font-weight: bold;">${dataLoadingTime}</span> 秒</div>
                        <div>• 模型训练耗时: <span style="color: #28a745; font-weight: bold;">${trainingTime}</span> 秒</div>
                        <div>• 总用时: <span style="color: #dc3545; font-weight: bold;">${(parseFloat(dataLoadingTime) + parseFloat(trainingTime)).toFixed(2)}</span> 秒</div>
                        <div>• 完成轮次: <span style="color: #6f42c1; font-weight: bold;">${currentEpoch}/${maxEpochs}</span></div>
                    </div>
                </div>
                <div style="margin-left: 20px; text-align: center;">
                    <div style="font-size: 12px; color: #6c757d; margin-bottom: 5px;">训练状态</div>
                    <div style="
                        background: #28a745;
                        color: white;
                        padding: 8px 16px;
                        border-radius: 20px;
                        font-weight: bold;
                        font-size: 14px;
                    ">已完成 ✓</div>
                </div>
            </div>

            <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #b8dacc; display: flex; gap: 10px; flex-wrap: wrap;">
                <button onclick="startNewTraining()" style="
                    background: #28a745;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                ">🔄 开始新的训练</button>

                <button onclick="hideCompleteMessage()" style="
                    background: #6c757d;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                ">✕ 关闭</button>
            </div>
        </div>
    `;

    if ($('#trainingCompleteAlert').length === 0) {
        $('#progressContainer').append(completeMessage);
    }
}

function showTrainingFailedMessage() {
    const errorMessage = `
        <div id="trainingFailedAlert" style="
            margin: 20px 0;
            padding: 15px;
            background: linear-gradient(135deg, #f8d7da, #f5c6cb);
            border: 2px solid #dc3545;
            border-radius: 8px;
            color: #721c24;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        ">
            <div style="display: flex; align-items: center;">
                <span style="font-size: 24px; margin-right: 10px;">❌</span>
                <div style="flex: 1;">
                    <h4 style="margin: 0 0 5px 0; color: #721c24;">训练失败</h4>
                    <p style="margin: 0; font-size: 14px;">训练过程中出现错误，请检查数据格式和参数设置。</p>
                </div>
                <button onclick="$('#trainingFailedAlert').fadeOut(300, function() { $(this).remove(); })" style="
                    background: none;
                    border: none;
                    font-size: 18px;
                    cursor: pointer;
                    color: #721c24;
                ">✕</button>
            </div>
        </div>
    `;

    $('#progressContainer').append(errorMessage);
}

function hideCompleteMessage() {
    $('#trainingCompleteAlert').fadeOut(300, function () {
        $(this).remove();
    });
}

// ==================== 文件目录选择 ====================
function navigateToParent() {
    const parentPath = getParentPath(currentTrainingPath);
    loadDirectorySelector(parentPath);
}

function selectTrainingDirectory(path, event) {
    selectedTrainingPath = path;
    document.getElementById('selectedDataPath').value = path;
    currentTrainingPath = path;
    loadDirectorySelector(path);
    highlightSelectedItem(event.target);

    const selectionInfo = document.getElementById('trainingSelectionInfo');
    if (selectionInfo) {
        selectionInfo.innerHTML = '已选择数据目录: ' + path;
        selectionInfo.style.display = 'block';
    }
}

function selectTrainingFile(path, event) {
    selectedTrainingPath = path;
    document.getElementById('selectedDataPath').value = path;
    highlightSelectedItem(event.target);

    const selectionInfo = document.getElementById('trainingSelectionInfo');
    if (selectionInfo) {
        selectionInfo.innerHTML = '已选择数据文件: ' + path;
        selectionInfo.style.display = 'block';
    }
}

function highlightSelectedItem(target) {
    const allOptions = document.querySelectorAll('#trainingDirectoryContainer .selectable-item');
    allOptions.forEach(option => {
        option.classList.remove('selected');
    });
    if (target) {
        target.classList.add('selected');
    }
}

function loadDirectorySelector(path) {
    if (!path) path = '/user';
    currentTrainingPath = path;

    const xhr = new XMLHttpRequest();
    const url = 'fileSelecting.jsp?current_path=' + encodeURIComponent(path);
    xhr.open('GET', url, true);
    xhr.onreadystatechange = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            const element = document.getElementById("trainingDirectoryContainer");
            if (element) {
                element.innerHTML = xhr.responseText;
                updateTrainingBreadcrumb();
                attachDirectoryEvents();
            }
        }
    };
    xhr.send();
}

function updateTrainingBreadcrumb() {
    const parts = currentTrainingPath.split('/').filter(Boolean);
    let breadcrumbHtml = '<div class="path-bar">';
    breadcrumbHtml += '<span>当前路径: </span>';
    breadcrumbHtml += '<a href="javascript:loadDirectorySelector(\'/user\')">根目录</a>';

    let current = '';
    for (let i = 0; i < parts.length; i++) {
        current += '/' + parts[i];
        breadcrumbHtml += ' / <a href="javascript:loadDirectorySelector(\'' + current + '\')">' + parts[i] + '</a>';
    }

    if (currentTrainingPath !== '/user') {
        const parentPath = getParentPath(currentTrainingPath);
        breadcrumbHtml += ' <button onclick="loadDirectorySelector(\'' + parentPath + '\')" class="parent-btn" style="margin-left: 10px;">返回上级</button>';
    }

    breadcrumbHtml += '</div>';

    const breadcrumbElement = document.getElementById('trainingBreadcrumb');
    if (breadcrumbElement) {
        breadcrumbElement.innerHTML = breadcrumbHtml;
    }
}

function getParentPath(path) {
    if (path === '/user') return '/user';
    const parts = path.split('/').filter(Boolean);
    parts.pop();
    if (parts.length === 0) return '/user';
    return '/' + parts.join('/');
}

function attachDirectoryEvents() {
    const selectableItems = document.querySelectorAll('#trainingDirectoryContainer .selectable-item');
    selectableItems.forEach(item => {
        item.addEventListener('click', function (event) {
            const path = this.getAttribute('data-path');
            const type = this.getAttribute('data-type');
            if (type === 'directory') {
                selectTrainingDirectory(path, event);
            } else {
                selectTrainingFile(path, event);
            }
        });
    });
}

// ==================== 图表数据更新 ====================
function updateTrainingChart(latestData) {
    if (!latestData || latestData.epoch === undefined || latestData.epoch === 0) {
        return;
    }

    // 确保图表已准备好
    if (!checkChartReady()) {
        console.warn("图表未准备好，跳过更新");
        return;
    }

    const currentEpoch = latestData.epoch;
    const currentError = latestData.error || 0;

    try {
        const currentOption = trainingChart.getOption();
        let existingEpochs = currentOption.xAxis[0].data || [];
        let existingErrors = currentOption.series[0].data || [];

        if (!Array.isArray(existingEpochs)) existingEpochs = [];
        if (!Array.isArray(existingErrors)) existingErrors = [];

        const existingIndex = existingEpochs.indexOf(currentEpoch);
        if (existingIndex === -1) {
            existingEpochs.push(currentEpoch);
            existingErrors.push(currentError);
        } else {
            existingErrors[existingIndex] = currentError;
        }

        // 按epoch排序
        const combined = existingEpochs.map((epoch, index) => ({
            epoch,
            error: existingErrors[index]
        }));
        combined.sort((a, b) => a.epoch - b.epoch);

        const sortedEpochs = combined.map(item => item.epoch);
        const sortedErrors = combined.map(item => item.error);

        trainingChart.setOption({
            xAxis: {
                data: sortedEpochs
            },
            series: [{
                data: sortedErrors
            }]
        });
    } catch (error) {
        console.error("更新图表时出错:", error);
    }
}

// ==================== 训练进度更新 ====================
function updateData() {
    if (currentPhase === TRAINING_PHASES.COMPLETED ||
        currentPhase === TRAINING_PHASES.FAILED) {
        return;
    }

    $.ajax({
        url: 'getTrainingProgress.jsp',
        dataType: 'json',
        success: function (response) {
            if (!response || !response.data || response.data.length === 0) {
                console.log("无训练数据");
                return;
            }

            const trainingData = response.data;
            console.log("收到训练数据:", trainingData); // 调试日志

            const validTrainingData = trainingData.filter(item =>
                item && (item.epoch !== undefined && item.epoch > 0)
            );

            if (validTrainingData.length > 0) {
                const latestData = validTrainingData[validTrainingData.length - 1];
                const status = latestData.status || latestData.phase;

                console.log("最新数据状态:", status, "数据:", latestData);

                // 数据加载阶段
                if (status === "loading_data" || status === "data_loading") {
                    const dataLoadingProgress = latestData.data_loading_progress || latestData.progress || 0;
                    $('#dataLoadingProgressBar').css('width', dataLoadingProgress + '%');
                    $('#dataLoadingProgressText').text('数据加载进度: ' + dataLoadingProgress + '%');
                    updateDataLoadingDisplay(latestData);
                }
                // 训练阶段 - 修复这里的条件判断
                else if (status === "training" || status === "training_started" ||
                    (latestData.epoch && latestData.epoch > 0)) {

                    // 更新训练进度条
                    const progressPercent = latestData.progress_percent ||
                        (latestData.epoch && latestData.max_epochs ?
                            Math.round((latestData.epoch / latestData.max_epochs) * 100) : 0);

                    $('#trainingProgressBar').css('width', progressPercent + '%');
                    $('#trainingProgressText').text('训练进度: ' + progressPercent + '%');

                    // 更新训练信息
                    updateTrainingDisplay(latestData);

                    // 关键修复：确保图表被更新
                    // 更新最新数据到图表
                    if (latestData.epoch && latestData.error !== undefined) {
                        console.log("更新图表数据 - Epoch:", latestData.epoch, "Error:", latestData.error);
                        updateTrainingChart(latestData);
                    }

                    // 也可以更新所有有效数据到图表
                    validTrainingData.forEach(data => {
                        if (data.epoch > 0 && data.error !== undefined) {
                            updateTrainingChart(data);
                        }
                    });
                }

                updateInformationDisplay(latestData);
            }
        },
        error: function (xhr, status, error) {
            console.error("获取进度失败: " + error);
        }
    });
}

function updateDataLoadingDisplay(data) {
    const dataLoadingProgress = data.data_loading_progress || 0;
    const currentDataset = data.current_dataset || '-';
    const loadedFiles = data.loaded_files || 0;
    const totalFiles = data.total_files || 0;

    $('#dataLoadingProgress').text(dataLoadingProgress.toFixed(1));
    $('#currentDataset').text(currentDataset);
    $('#loadedFiles').text(loadedFiles);
    $('#totalFiles').text(totalFiles);
}

function updateTrainingDisplay(data) {
    const currentEpoch = data.epoch || 0;
    const maxEpochs = data.max_epochs || 0;

    $('#currentEpoch').text(currentEpoch);
    $('#maxEpochs').text(maxEpochs);

    if (currentEpoch > 0 && maxEpochs > 0) {
        const calculatedProgress = Math.min(Math.round((currentEpoch / maxEpochs) * 100), 100);
        $('#trainingProgressBar').css('width', calculatedProgress + '%');
        $('#trainingProgressText').text('训练进度: ' + calculatedProgress + '%');
    }

    if (data.epoch > 0) {
        updateTrainingChart(data);
    }
}

function updateInformationDisplay(data) {
    const dataLoadingProgress = data.data_loading_progress || 0;
    const currentDataset = data.current_dataset || '-';
    const loadedFiles = data.loaded_files || 0;
    const totalFiles = data.total_files || 0;
    const currentEpoch = data.epoch || 0;
    const maxEpochs = data.max_epochs || 0;
    const progressPercent = data.progress_percent || 0;

    $('#dataLoadingProgress').text(dataLoadingProgress.toFixed(1));
    $('#currentDataset').text(currentDataset);
    $('#loadedFiles').text(loadedFiles);
    $('#totalFiles').text(totalFiles);
    $('#currentEpoch').text(currentEpoch);
    $('#maxEpochs').text(maxEpochs);

    if (currentEpoch > 0 && maxEpochs > 0) {
        const calculatedProgress = Math.min(Math.round((currentEpoch / maxEpochs) * 100), 100);
        $('#trainingProgressBar').css('width', calculatedProgress + '%');
        $('#trainingProgressText').text('训练进度: ' + calculatedProgress + '%');
    } else {
        $('#trainingProgressBar').css('width', progressPercent + '%');
        $('#trainingProgressText').text('训练进度: ' + progressPercent + '%');
    }
}

// ==================== 训练重置 ====================
function startNewTraining() {
    const userConfirmed = confirm('确定要开始新的训练吗？这将重置当前训练状态。');
    if (!userConfirmed) {
        return;
    }
    resetTrainingState();
    showResetSuccessMessage();
}

function resetTrainingState() {
    hideCompleteMessage();
    $('#trainingFailedAlert').remove();
    stopAllTimers();
    stopPhaseMonitoring();
    initializeTimers();
    resetTrainingForm();
    resetTrainingChart();
    resetProgressBars();
    resetTrainingPhase();
}

function resetTrainingForm() {
    $('#selectedDataPath').val('');
    $('#trainingSelectionInfo').hide().html('');
    $('#hidden_layer_sizes').val('3');
    $('#max_iter').val('32');
    $('#learningRate').val('0.01');
    $('#modelType').val('train_cnn_img_classifier');
    loadDirectorySelector('/user');
}
function updateChartStatus(status) {
    const statusText = document.getElementById('chartStatusText');
    if (statusText) {
        statusText.textContent = status;
        statusText.style.color = status.includes('失败') ? '#dc3545' :
            status.includes('成功') ? '#28a745' : '#666';
    }
}

function updateChartDataInfo(epoch, error, pointCount) {
    document.getElementById('latestEpoch').textContent = epoch || '0';
    document.getElementById('latestError').textContent = error ? error.toFixed(4) : '0.000';
    document.getElementById('dataPointCount').textContent = pointCount || '0';
}

// 修改 updateTrainingChart 函数
function updateTrainingChart(latestData) {
    if (!latestData || latestData.epoch === undefined || latestData.epoch === 0) {
        updateChartStatus('等待训练数据...');
        return;
    }

    if (!checkChartReady()) {
        updateChartStatus('图表未准备好');
        console.warn("图表未准备好，跳过更新");
        return;
    }

    try {
        const currentOption = trainingChart.getOption();
        let existingEpochs = currentOption.xAxis && currentOption.xAxis[0] ?
            currentOption.xAxis[0].data || [] : [];
        let existingErrors = currentOption.series && currentOption.series[0] ?
            currentOption.series[0].data || [] : [];

        // 添加新数据点
        const existingIndex = existingEpochs.indexOf(latestData.epoch);
        if (existingIndex === -1) {
            existingEpochs.push(latestData.epoch);
            existingErrors.push(latestData.error || 0);
        } else {
            existingErrors[existingIndex] = latestData.error || 0;
        }

        // 更新图表
        trainingChart.setOption({
            xAxis: {
                data: existingEpochs
            },
            series: [{
                data: existingErrors
            }]
        });

        // 更新状态显示
        updateChartStatus('数据更新成功');
        updateChartDataInfo(latestData.epoch, latestData.error, existingEpochs.length);

        console.log(`图表更新: Epoch=${latestData.epoch}, Error=${latestData.error}`);

    } catch (error) {
        console.error("更新图表时出错:", error);
        updateChartStatus('更新失败: ' + error.message);
    }
}
function resetProgressBars() {
    $('#dataLoadingProgressBar').css('width', '0%');
    $('#trainingProgressBar').css('width', '0%');
    $('#dataLoadingProgressText').text('数据加载进度: 0%');
    $('#trainingProgressText').text('训练进度: 0%');
    $('#dataLoadingProgressBar').css('background', '#17a2b8');
    $('#trainingProgressBar').css('background', '#28a745');
}

function resetTrainingPhase() {
    currentPhase = TRAINING_PHASES.NOT_STARTED;
    updatePhaseDisplay();
    $('#dataLoadingSection').show();
    $('#trainingSection').show();
    $('#trainingStatus').text('等待开始...').css('color', '#007bff');
    $('#dataLoadingStatus').text('等待开始');
}

function showResetSuccessMessage() {
    const messageHtml = `
        <div id="resetSuccessMessage" style="
            position: fixed;
            top: 20px;
            right: 20px;
            background: #28a745;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10001;
            display: flex;
            align-items: center;
            gap: 10px;
        ">
            <span style="font-size: 20px;">✅</span>
            <div>
                <div style="font-weight: bold;">重置成功</div>
                <div style="font-size: 12px; opacity: 0.9;">可以开始新的训练了</div>
            </div>
        </div>
    `;

    $('body').append(messageHtml);
    setTimeout(() => {
        $('#resetSuccessMessage').fadeOut(300, function () {
            $(this).remove();
        });
    }, 3000);
}

// ==================== 页面初始化 ====================
window.onload = function () {
    loadDirectorySelector('/user');

    // 延迟初始化图表，确保DOM和echarts完全加载
    setTimeout(() => {
        initializeChart();
    }, 1000);

    initializeTimers();
};

window.addEventListener('beforeunload', function () {
    stopAllTimers();
    stopPhaseMonitoring();
});

document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
        console.log("页面隐藏，暂停非必要操作");
    }
});
