// ==================== 全局样式定义 ====================
// 添加CSS动画
(function addGlobalStyles() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }        
        @keyframes slideOutRight {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
})();

// ==================== 所有逻辑放进 DOM 加载完成 ✅====================
$(document).ready(function() {

    // ==================== Var ====================
    let dataLoadingTimer = 0;
    let trainingTimer = 0;
    let dataLoadingSeconds = 0;
    let trainingSeconds = 0;
    let currentPhase = 'not_started';
    let phaseCheckInterval = null;
    let trainingCompletedFlag = false;

    // ✅ 显式声明，修复 Variable trainingChart implicitly declared
    let trainingChart = null;

    window.hasPlayedCompletionSound = false;
    window.progressUpdateInterval = null;

    const TRAINING_PHASES = {
        NOT_STARTED: 'not_started',
        LOADING_DATA: 'loading_data',
        TRAINING: 'training',
        COMPLETED: 'completed',
        FAILED: 'failed'
    };

    //================= Timer =================
    function initializeTimers() {
        dataLoadingSeconds = 0;
        trainingSeconds = 0;
        currentPhase = TRAINING_PHASES.NOT_STARTED;
        updateTimerDisplay();
    }

    function stopAllTimers() {
        stopDataLoadingTimer();
        stopTrainingTimer();
        if (phaseCheckInterval) {
            clearInterval(phaseCheckInterval);
            phaseCheckInterval = null;
        }
    }

    function startDataLoadingTimer() {
        stopAllTimers();
        dataLoadingSeconds = 0;
        currentPhase = TRAINING_PHASES.LOADING_DATA;
        updateTimerDisplay();
        dataLoadingTimer = setInterval(function () {
            dataLoadingSeconds += 0.1;
            updateTimerDisplay();
        }, 100);
    }

    function stopDataLoadingTimer() {
        if (dataLoadingTimer) {
            clearInterval(dataLoadingTimer);
            dataLoadingTimer = null;
            $('#dataLoadingTime').text(dataLoadingSeconds.toFixed(4));
        }
    }

    function startTrainingTimer() {
        trainingSeconds = 0;
        currentPhase = TRAINING_PHASES.TRAINING;
        updateTimerDisplay();
        trainingTimer = setInterval(function () {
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

    function updateTimerDisplay() {
        if (currentPhase === TRAINING_PHASES.LOADING_DATA && dataLoadingTimer) {
            $('#dataLoadingTime').text(dataLoadingSeconds.toFixed(2));
        } else if (currentPhase === TRAINING_PHASES.TRAINING && trainingTimer) {
            $('#trainingTime').text(trainingSeconds.toFixed(2));
        }
        updatePhaseDisplay();
    }

    //================= Chart =================
    function initializeChart() {
        const chartElement = document.getElementById('trainingChart');
        if (!chartElement) {
            console.error("图表容器未找到");
            return false;
        }
        if (trainingChart) {
            trainingChart.dispose();
        }
        trainingChart = echarts.init(chartElement);

        const option = {
            title: { text: '训练误差 - 运行时间曲线', left: 'center' },
            tooltip: { trigger: 'axis' },
            grid: { left: '10%', right: '8%', bottom: '15%', top: '15%', containLabel: true },
            xAxis: {
                type: 'value', name: '运行时间 (秒)', min: 0,
                axisLabel: { formatter: function(v){return v<60?v+'秒':Math.floor(v/60)+'分'+Math.floor(v%60)+'秒'} }
            },
            yAxis: { type: 'value', name: '误差值', scale: true },
            series: [{
                name: '训练误差', type: 'line', smooth: true,
                data: [], symbolSize: 6, lineStyle: { width:2 }
            }],
            graphic: [{
                type: 'text', left: 'center', top: 'middle',
                style: { text: '暂无训练数据\n请开始训练后查看', fontSize:16, fill:'#999' }
            }]
        };
        trainingChart.setOption(option);

        window.addEventListener('resize', function () {
            if (trainingChart) trainingChart.resize();
        });
        return true;
    }

    function resetTrainingChart() {
        if (!trainingChart) {
            reinitializeChart();
            return;
        }
        try {
            trainingChart.setOption({
                title: { text: '训练误差 - 运行时曲线' },
                xAxis: { type: 'value', name: '运行时长 (秒)', min: 0 },
                series: [{ data: [] }],
                graphic: [{
                    type: 'text', left: 'center', top: 'middle',
                    style: { text: '暂无训练数据\n请开始训练', fontSize:16, fill:'#999' }
                }]
            }, true);
        } catch (e) {
            reinitializeChart();
        }
    }

    function reinitializeChart() {
        const chartElement = document.getElementById('trainingChart');
        if (!chartElement) return;
        if (trainingChart) trainingChart.dispose();
        trainingChart = echarts.init(chartElement);
        trainingChart.setOption({
            title: { text: '训练误差 - 运行时曲线', left: 'center' },
            tooltip: { trigger: 'axis' },
            xAxis: { type: 'value', name: '运行时长 (秒)', min: 0 },
            yAxis: { type: 'value', name: '误差值', scale: true },
            series: [{ name: '训练误差', type: 'line', data: [], smooth:0.3 }]
        });
    }

    function updateTimeErrorChart(response) {
        console.log("✅ 进入图表更新函数，后端返回完整响应：", response);

        // 1. 基础空值校验
        if (!response || !response.data || response.data.length === 0) {
            console.warn("⚠️ 后端返回空数据，图表无法渲染");
            if (typeof trainingChart !== 'undefined' && trainingChart) {
                trainingChart.setOption({
                    series: [{ data: [] }],
                    graphic: [{
                        type: 'text',
                        left: 'center',
                        top: 'middle',
                        style: {
                            text: '暂无训练数据\n后端未返回有效数据',
                            fontSize: 16,
                            fontWeight: 'bold',
                            fill: '#999'
                        }
                    }]
                }, true);
            }
            return;
        }

        const chartData = response.data;
        console.log("📊 后端返回的原始数据数组：", chartData);

        // 2. 放宽过滤条件：只要有epoch和error，就是有效数据（不再强制要求training_duration）
        const trainingData = chartData.filter(item => {
            const hasValidError = item.error !== undefined && item.error !== null && !isNaN(Number(item.error));
            const hasValidEpoch = item.epoch !== undefined && item.epoch !== null && !isNaN(Number(item.epoch));
            return hasValidError && hasValidEpoch;
        });

        console.log("🔍 过滤后的有效数据数量：", trainingData.length);
        if (trainingData.length === 0) {
            console.warn("⚠️ 没有符合条件的有效训练数据");
            return;
        }

        // 3. 按epoch排序，保证曲线顺序正确
        const sortedData = trainingData.slice().sort((a, b) => (Number(a.epoch) || 0) - (Number(b.epoch) || 0));

        // 4. 兜底X轴逻辑：优先用training_duration，没有就用epoch，再没有就用序号
        const chartSeriesData = sortedData.map((item, index) => {
            // 优先用训练时长，没有就用epoch当X轴
            const xValue = item.training_duration !== undefined && item.training_duration !== null && !isNaN(Number(item.training_duration))
                ? Number(item.training_duration)
                : Number(item.epoch) || index + 1;

            const yValue = Number(item.error) || 0;
            const epoch = Number(item.epoch) || index + 1;
            const status = item.status || 'training';

            return [xValue, yValue, epoch, status];
        });

        console.log("📈 最终渲染到图表的数据：", chartSeriesData);

        // 5. 强制全量更新图表，清除旧配置干扰
        if (typeof trainingChart !== 'undefined' && trainingChart) {
            try {
                // 先清空所有graphic元素，避免文字遮挡
                trainingChart.setOption({ graphic: [] }, false);

                // 计算X轴最大值，留10%余量
                const maxX = Math.max(...chartSeriesData.map(item => item[0])) || 32;
                const xAxisMax = Math.ceil(maxX * 1.1);

                // 自动判断X轴标题
                const hasTrainingDuration = chartData.some(item => item.training_duration !== undefined);
                const xAxisName = hasTrainingDuration ? '运行时长 (秒)' : '训练轮次 (Epoch)';

                const option = {
                    title: { text: '训练误差 - 运行时曲线', left: 'center' },
                    tooltip: {
                        trigger: 'axis',
                        formatter: function (params) {
                            if (!params || params.length === 0) return '';
                            const point = params[0];
                            const xVal = point.value[0];
                            const error = point.value[1];
                            const epoch = point.value[2];
                            return `
                            <div><b>训练轮次：${epoch}</b></div>
                            <div>${hasTrainingDuration ? '运行时长：' + xVal + '秒' : ''}</div>
                            <div>误差值：${error.toFixed(6)}</div>
                        `;
                        }
                    },
                    grid: { left: '10%', right: '8%', bottom: '15%', top: '15%', containLabel: true },
                    xAxis: {
                        type: 'value',
                        name: xAxisName,
                        min: 0,
                        max: xAxisMax,
                        nameLocation: 'middle',
                        nameGap: 40
                    },
                    yAxis: {
                        type: 'value',
                        name: '误差值',
                        scale: true
                    },
                    series: [{
                        name: '训练误差',
                        type: 'line',
                        data: chartSeriesData,
                        smooth: 0.3,
                        symbol: 'circle',
                        symbolSize: 6,
                        lineStyle: { width: 3, color: '#1890ff' },
                        areaStyle: {
                            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                                { offset: 0, color: 'rgba(24, 144, 255, 0.3)' },
                                { offset: 1, color: 'rgba(24, 144, 255, 0.05)' }
                            ])
                        }
                    }]
                };

                // true = 全量替换旧配置，强制刷新图表
                trainingChart.setOption(option, true);
                // 强制重绘，解决容器渲染问题
                trainingChart.resize();

                console.log("✅ 图表曲线渲染成功！");

            } catch (error) {
                console.error("❌ 图表更新失败：", error);
            }
        }
    }

    //================= State =================
    function resetTrainingState() {
        hideCompleteMessage();
        stopAllTimers();
        stopPhaseMonitoring();
        if (window.progressUpdateInterval) clearInterval(window.progressUpdateInterval);
        initializeTimers();
        resetTrainingForm();
        resetTrainingChart();
        resetProgressBars();
        resetTrainingPhase();
        currentPhase = TRAINING_PHASES.NOT_STARTED;
        window.hasPlayedCompletionSound = false;
    }

    //================= PhaseMonitoring =================
    function startPhaseMonitoring() {
        if (phaseCheckInterval) clearInterval(phaseCheckInterval);
        phaseCheckInterval = setInterval(checkTrainingPhase, 1000);
        console.log("▶️ 开始阶段监控", phaseCheckInterval);
    }

    function stopPhaseMonitoring() {
        if (phaseCheckInterval) {
            clearInterval(phaseCheckInterval);
            phaseCheckInterval = null;
            console.log("停止训练阶段监控");
        }
    }

    function checkTrainingPhase() {
        if (currentPhase === TRAINING_PHASES.COMPLETED || currentPhase === TRAINING_PHASES.FAILED) return;
        $.getJSON('getTrainingPhase.jsp', function(res) {
            const phase = res.phase;
            $.getJSON('getTrainingProgress.jsp', function(pRes) {
                if (phase !== currentPhase) handlePhaseChange(phase);
                viewTrainingResults();
                if (phase === TRAINING_PHASES.TRAINING) {
                    updateTrainingProgress(pRes.data[pRes.data.length-1] || {});
                }
            });
        });
    }

    function resetTrainingPhase() {
        currentPhase = TRAINING_PHASES.NOT_STARTED;
        updatePhaseDisplay();
        $('#dataLoadingSection').show();
        $('#trainingSection').show();
        $('#trainingStatus').text('等待开始...');
        $('#dataLoadingStatus').text('等待开始');
    }

    function handlePhaseChange(newPhase) {
        const oldPhase = currentPhase;
        currentPhase = newPhase;

        console.log(`阶段变化处理: ${oldPhase} -> ${newPhase}`);

        switch (newPhase) {
            case TRAINING_PHASES.LOADING_DATA:
                if (oldPhase === TRAINING_PHASES.NOT_STARTED) {
                    startDataLoadingTimer();
                }
                break;
            case TRAINING_PHASES.TRAINING:
                stopDataLoadingTimer();
                startTrainingTimer();
                $('#dataLoadingSection').hide();
                $('#trainingSection').show();
                break;
            case TRAINING_PHASES.COMPLETED:
            case TRAINING_PHASES.FAILED:
                // ✅ 关键修复：先强制拉取最后一次数据，渲染图表
                updateData();
                // 延迟关闭定时器，给图表渲染留足够时间
                setTimeout(() => {
                    stopAllTimers();
                    stopPhaseMonitoring();
                }, 800);
                updateTimerDisplay();
                // 延迟显示完成消息，保证曲线先渲染完
                if (newPhase === TRAINING_PHASES.COMPLETED) {
                    setTimeout(() => {
                        showTrainingCompleteMessage();
                    }, 1000);
                }
                break;
        }
        updatePhaseDisplay();
    }
    function updatePhaseDisplay() {
        let statusText = '';
        let dataLoadingStatus = '';
        switch (currentPhase) {
            case TRAINING_PHASES.NOT_STARTED:
                statusText = 'Waiting to start...'; dataLoadingStatus='Waiting to start';
                $('#dataLoadingSection').hide(); $('#trainingSection').hide(); break;
            case TRAINING_PHASES.LOADING_DATA:
                statusText='Loading data...'; dataLoadingStatus='Loading data';
                $('#dataLoadingSection').show(); $('#trainingSection').hide(); break;
            case TRAINING_PHASES.TRAINING:
                statusText='Training...'; dataLoadingStatus='Data loaded';
                $('#dataLoadingSection').show(); $('#trainingSection').show(); break;
            case TRAINING_PHASES.COMPLETED:
                statusText='Training completed'; dataLoadingStatus='Data loaded'; break;
            case TRAINING_PHASES.FAILED:
                statusText='Training failed'; dataLoadingStatus='Data loaded'; break;
        }
        $('#trainingStatus').text(statusText);
        $('#dataLoadingStatus').text(dataLoadingStatus);
    }

    //================= DirectorySelect =================
    let currentTrainingPath = '/user';
    let selectedTrainingPath = '';

    function navigateToParent() {
        const parent = getParentPath(currentTrainingPath);
        loadDirectorySelector(parent);
    }

    function getParentPath(path) {
        if (path === '/user') return '/user';
        const parts = path.split('/').filter(Boolean);
        parts.pop();
        return parts.length ? '/' + parts.join('/') : '/user';
    }

    function loadDirectorySelector(path) {
        if (!path) path = '/user';
        currentTrainingPath = path;
        console.log('正在加载目录:', path); // 调试信息
        const xhr = new XMLHttpRequest();
        xhr.open('GET', 'fileSelecting.jsp?current_path='+encodeURIComponent(path), true);
        xhr.onload = function() {
            if (xhr.status === 200) {
                $('#trainingDirectoryContainer').html(xhr.responseText);
                updateTrainingBreadcrumb();
                attachDirectoryEvents();
            }
        };
        xhr.send();
    }

    function updateTrainingBreadcrumb() {
        const parts = currentTrainingPath.split('/').filter(Boolean);
        let html = '<div class="path-bar"><span>当前路径: </span><a href="javascript:loadDirectorySelector(\'/user\')">根目录</a>';
        let curr = '';
        parts.forEach(p => {
            curr += '/' + p;
            html += ' / <a href="javascript:loadDirectorySelector(\''+curr+'\')">'+p+'</a>';
        });
        if (currentTrainingPath !== '/user') {
            html += ' <button onclick="navigateToParent()" class="parent-btn">返回上级</button>';
        }
        html += '</div>';
        $('#trainingBreadcrumb').html(html);
    }

    function attachDirectoryEvents() {
        $('.selectable-item').off('click').on('click', function() {
            const path = $(this).data('path');
            const type = $(this).data('type');
            if (type === 'directory') {
                selectTrainingDirectory(path);
            } else {
                selectTrainingFile(path);
            }
        });
    }

    function selectTrainingDirectory(path) {
        selectedTrainingPath = path;
        $('#selectedDataPath').val(path);
        currentTrainingPath = path;
        loadDirectorySelector(path);
        $('#trainingSelectionInfo').text('已选择数据目录: '+path).show();
    }

    function selectTrainingFile(path) {
        selectedTrainingPath = path;
        $('#selectedDataPath').val(path);
        $('#trainingSelectionInfo').text('已选择数据文件: '+path).show();
    }

    //================= Progress =================
    function updateDataLoadingProgress(data) {
        const p = data.progress_percent || 0;
        $('#dataLoadingProgressBar').css('width', p+'%');
        $('#dataLoadingProgressText').text('数据加载进度: '+p+'%');
        if (p >= 100) {
            stopDataLoadingTimer();
            startTrainingTimer();
            $('#dataLoadingSection').hide(); $('#trainingSection').show();
        }
    }

    function updateTrainingProgress(data) {
        const p = data.progress_percent || 0;
        const epoch = data.epoch || 0;
        const max = localStorage.getItem('maxIter') || 32;
        $('#trainingProgressBar').css('width', p+'%');
        $('#trainingProgressText').text('训练进度: '+p+'%');
        $('#currentEpoch').text(epoch);
        $('#maxEpochs').text(max);
        if (p >= 100 && epoch >= max) {
            currentPhase = TRAINING_PHASES.COMPLETED;
            stopTrainingTimer();
            showTrainingCompleteMessage();
            stopPhaseMonitoring();
        }
    }

    function updateProgressDisplay(data) {
        if (!data || data.length ===0) return;
        const last = data[data.length-1];
        if (last.status === 'loading_data') updateDataLoadingProgress(last);
        if (last.status === 'training') updateTrainingProgress(last);
        if (last.status === 'completed') showTrainingCompleteMessage();
    }

    function showTrainingFailed() {
        currentPhase = TRAINING_PHASES.FAILED;
        stopAllTimers();
        const html = `
        <div id="trainingFailedAlert" style="padding:15px; background:#f8d7da; border:1px solid #dc3545; border-radius:8px;">
            <h4>训练失败</h4>
            <button onclick="retryTraining()">重新尝试</button>
            <button onclick="hideFailedMessage()">关闭</button>
        </div>`;
        $('#progressContainer').append(html);
    }

    function resetProgressBars() {
        $('#dataLoadingProgressBar,#trainingProgressBar').css('width','0%');
        $('#dataLoadingProgressText,#trainingProgressText').text('数据加载进度: 0%').text('训练进度: 0%');
    }

    //================= Data =================
    function updateData() {
        if (currentPhase===TRAINING_PHASES.COMPLETED||currentPhase===TRAINING_PHASES.FAILED) {
            if (window.progressUpdateInterval) clearInterval(window.progressUpdateInterval);
            return;
        }
        $.getJSON('getTrainingProgress.jsp', function(res) {
            updateTimeErrorChart(res);
            updateProgressDisplay(res.data);
        });
    }

    function clearTrainingHistory() {}

    //================= Message =================
    function showTrainingCompleteMessage() {
        // 防止重复调用
        if ($('#trainingCompleteAlert').length > 0) {
            console.log("训练完成消息已存在，跳过重复显示");
            return;
        }

        // 检查是否已经播放过音效
        if (!window.hasPlayedCompletionSound) {
            playCompletionSound();
            window.hasPlayedCompletionSound = true;
        }

        const trainingTime = $('#trainingTime').text();
        const dataLoadingTime = $('#dataLoadingTime').text();
        const currentEpoch = $('#currentEpoch').text();
        const maxEpochs = $('#maxEpochs').text();

        console.log(`训练完成！数据加载: ${dataLoadingTime}秒, 训练: ${trainingTime}秒, 总用时: ${(parseFloat(dataLoadingTime) + parseFloat(trainingTime)).toFixed(2)}秒`);

        // 创建完成消息容器
        let completeMessage = `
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
            
            <!-- 操作按钮 -->
            <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #b8dacc; display: flex; gap: 10px; flex-wrap: wrap;">
                <button onclick="viewTrainingResults()" style="
                    background: #007bff;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                ">📊 查看详细结果</button>
                
                <button onclick="exportTrainingData()" style="
                    background: #17a2b8;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                ">📥 导出训练数据</button>
                
                <button id="startNewTrainingBtn" style="
                    background: #28a745;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                ">🔄 开始新的训练</button>
                
                <button id="closeCompleteMessageBtn" style="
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

        // 插入到训练进度区域
        const progressContainer = $('#progressContainer');
        if ($('#trainingCompleteAlert').length === 0) {
            progressContainer.append(completeMessage);

            // 为按钮绑定事件
            setTimeout(() => {
                $('#startNewTrainingBtn').on('click', function (e) {
                    e.stopPropagation();
                    startNewTraining();
                });

                $('#closeCompleteMessageBtn').on('click', function (e) {
                    e.stopPropagation();
                    hideCompleteMessage();
                });
            }, 100);
        }

        // 添加动画效果
        setTimeout(() => {
            $('#trainingCompleteAlert').hide().fadeIn(500);
        }, 100);

        // ✅ 注释掉这里，不再给图表加遮挡的文字
        // updateChartForCompletion();
    }

    function hideCompleteMessage() {
        $('#trainingCompleteAlert').remove();
    }

    function hideFailedMessage() {
        $('#trainingFailedAlert').remove();
    }

    function viewTrainingResults() {
        $.getJSON('getTrainingProgress.jsp', function(res) {
            updateTimeErrorChart(res);
        });
    }

    function getStatusText(s) {
        const map = {loading_data:'加载中', training:'训练中', completed:'已完成', failed:'失败'};
        return map[s]||s;
    }

    function exportTrainingData() {
        $.getJSON('getTrainingProgress.jsp', function(res) {
            const csv = 'Epoch,Error,Status\n' + res.data.map(i=>`${i.epoch},${i.error},${i.status}`).join('\n');
            const blob = new Blob([csv],{type:'text/csv'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href=url; a.download='training_data.csv';
            a.click(); URL.revokeObjectURL(url);
        });
    }

    function playCompletionSound() {}
    function playFailureSound() {}

    //================= Train =================
    function startNewTraining() {
        if (!confirm('确定开始新训练？')) return;
        resetTrainingState();
        hideCompleteMessage();
    }

    function resetTrainingForm() {
        $('#selectedDataPath').val('');
        $('#trainingSelectionInfo').hide();
        $('#hidden_layer_sizes').val(3);
        $('#max_iter').val(32);
        $('#learningRate').val(0.01);
        $('#modelType').val('train_cnn_img_classifier');
        loadDirectorySelector('/user');
    }

    function retryTraining() {
        hideFailedMessage();
        startTraining();
    }

    // 开始训练
    function startTraining() {
        const path = $('#selectedDataPath').val();
        if (!path) { alert('请选择数据文件或目录'); return; }

        const modelType = $('#modelType').val();
        const hidden = parseInt($('#hidden_layer_sizes').val());
        const maxIter = parseInt($('#max_iter').val());
        const lr = parseFloat($('#learningRate').val());

        localStorage.setItem('maxIter', maxIter);
        resetTrainingChart();
        initializeTimers();
        startPhaseMonitoring();

        fetch(`modelTraining.jsp?modelType=${modelType}&hiddenLayerSizes=${hidden}&maxIter=${maxIter}&learningRate=${lr}&dataPath=${encodeURIComponent(path)}`)
            .then(()=>{
                alert('训练已开始');
                if (window.progressUpdateInterval) clearInterval(window.progressUpdateInterval);
                window.progressUpdateInterval = setInterval(updateData, 1000);
            });
    }

    // ==================== 页面加载完成自动执行 ====================
    loadDirectorySelector('/user');
    initializeChart();
    initializeTimers();

    // 把函数暴露到全局，让 HTML 的 onclick 能调用
    window.startTraining = startTraining;
    window.startNewTraining = startNewTraining;
    window.navigateToParent = navigateToParent;
    window.retryTraining = retryTraining;
    window.hideCompleteMessage = hideCompleteMessage;
    window.hideFailedMessage = hideFailedMessage;
    window.viewTrainingResults = viewTrainingResults;
    window.exportTrainingData = exportTrainingData;

});
