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

// ==================== Var ====================

    let dataLoadingTimer = 0;
    let trainingTimer = 0;
    let dataLoadingSeconds = 0;
    let trainingSeconds = 0;
    let currentPhase = 'not_started';
    let phaseCheckInterval = null;
    let trainingCompletedFlag = false;

    let trainingChart;

    window.hasPlayedCompletionSound = false;
    window.progressUpdateInterval = null;

// training phases
    const TRAINING_PHASES = {
        NOT_STARTED: 'not_started',
        LOADING_DATA: 'loading_data',
        TRAINING: 'training',
        COMPLETED: 'completed',
        FAILED: 'failed'
    };


//================= Timer =================
    function initializeTimers() {
        // stopAllTimers();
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
            console.log("⏹️ Stage monitoring stopped");
        }
    }

    function startDataLoadingTimer() {
        stopAllTimers();
        dataLoadingSeconds = 0;
        currentPhase = TRAINING_PHASES.LOADING_DATA;

        console.log("🚀 startDataLoadingTiming");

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
            console.log("⏹️ stopLoadingTiming,lastTime: " + dataLoadingSeconds.toFixed(4) + "sec");

            $('#dataLoadingTime').text(dataLoadingSeconds.toFixed(4));
        }
    }

    function startTrainingTimer() {
        trainingSeconds = 0;
        currentPhase = TRAINING_PHASES.TRAINING;

        console.log("🚀 startTrainingTiming");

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
            console.log("⏹️ stopTrainingTiming,lastTime: " + trainingSeconds.toFixed(2) + "秒");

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

        if (typeof trainingChart !== 'undefined' && trainingChart) {
            trainingChart.dispose();
        }

        trainingChart = echarts.init(chartElement);

        const option = {
            title: {
                text: '训练误差 - 运行时间曲线',
                left: 'center',
                textStyle: {
                    fontSize: 18,
                    fontWeight: 'bold',
                    color: '#333'
                }
            },
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderColor: '#ddd',
                borderWidth: 1,
                textStyle: {
                    color: '#333'
                },
                formatter: function (params) {
                    if (!params || params.length === 0) return '';

                    const point = params[0];
                    const runtimeSeconds = point.value[0]; // 运行时间（秒）
                    const error = point.value[1]; // 误差值
                    const epoch = point.value[2]; // 轮次

                    // 格式化运行时间
                    let timeFormat = '';
                    if (runtimeSeconds < 60) {
                        timeFormat = `${runtimeSeconds.toFixed(1)}秒`;
                    } else if (runtimeSeconds < 3600) {
                        const minutes = Math.floor(runtimeSeconds / 60);
                        const seconds = (runtimeSeconds % 60).toFixed(1);
                        timeFormat = `${minutes}分${seconds}秒`;
                    } else {
                        const hours = Math.floor(runtimeSeconds / 3600);
                        const minutes = Math.floor((runtimeSeconds % 3600) / 60);
                        timeFormat = `${hours}小时${minutes}分`;
                    }

                    return `
                    <div style="font-weight: bold; margin-bottom: 8px;">训练进度</div>
                    <div>⏱️ 运行时间: <b>${timeFormat}</b></div>
                    <div>📊 训练轮次: <b>${epoch}</b></div>
                    <div>📈 当前误差: <b>${typeof error === 'number' ? error.toFixed(6) : error}</b></div>
                `;
                }
            },
            grid: {
                left: '10%',
                right: '8%',
                bottom: '15%',
                top: '15%',
                containLabel: true
            },
            xAxis: {
                type: 'value',
                name: '运行时间 (秒)',  // 明确标注单位是秒
                nameLocation: 'middle',
                nameGap: 40,
                nameTextStyle: {
                    fontSize: 14,
                    fontWeight: 'bold',
                    color: '#555'
                },
                min: 0,  // 强制从0开始
                axisLabel: {
                    formatter: function (value) {
                        if (value < 60) {
                            return value.toFixed(0) + '秒';
                        } else {
                            const minutes = Math.floor(value / 60);
                            const seconds = Math.floor(value % 60);
                            return minutes + '分' + (seconds > 0 ? seconds + '秒' : '');
                        }
                    },
                    color: '#666',
                    fontSize: 12
                },
                axisLine: {
                    lineStyle: {
                        color: '#999',
                        width: 1
                    }
                },
                splitLine: {
                    show: true,
                    lineStyle: {
                        type: 'dashed',
                        color: '#e8e8e8'
                    }
                }
            },
            yAxis: {
                type: 'value',
                name: '误差值',
                nameLocation: 'middle',
                nameGap: 50,
                nameTextStyle: {
                    fontSize: 14,
                    fontWeight: 'bold',
                    color: '#555'
                },
                scale: true,
                axisLabel: {
                    formatter: function (value) {
                        if (value < 0.01) {
                            return value.toExponential(2);
                        }
                        return value.toFixed(4);
                    },
                    color: '#666',
                    fontSize: 12
                },
                splitLine: {
                    show: true,
                    lineStyle: {
                        type: 'dashed',
                        color: '#e0e0e0'
                    }
                }
            },
            series: [{
                name: '训练误差',
                type: 'line',
                symbol: 'circle',
                symbolSize: 6,
                showSymbol: true,
                smooth: true,
                itemStyle: {
                    color: '#1890ff'
                },
                lineStyle: {
                    color: '#1890ff',
                    width: 2
                },
                areaStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{
                        offset: 0,
                        color: 'rgba(24, 144, 255, 0.3)'
                    }, {
                        offset: 1,
                        color: 'rgba(24, 144, 255, 0.1)'
                    }])
                },
                data: []
            }],
            graphic: [{
                type: 'text',
                left: 'center',
                top: 'middle',
                style: {
                    text: '暂无训练数据\n请开始训练后查看',
                    fontSize: 16,
                    fontWeight: 'bold',
                    fill: '#999',
                    textAlign: 'center',
                    lineHeight: 24
                }
            }]
        };

        trainingChart.setOption(option);

        window.addEventListener('resize', function () {
            if (trainingChart) {
                trainingChart.resize();
            }
        });

        return true;
    }

    function resetTrainingChart() {
        // 先检查图表实例是否存在且有效
        if (typeof trainingChart === 'undefined' || !trainingChart) {
            console.warn("图表实例不存在，正在重新初始化...");
            reinitializeChart();
            return;
        }

        try {
            // 检查图表是否已初始化且有效
            trainingChart.getOption();

            // 重置图表 - 设置为运行时从0开始
            trainingChart.setOption({
                title: {
                    text: '训练误差 - 运行时曲线'
                },
                xAxis: {
                    type: 'value',
                    name: '运行时长 (秒)',
                    min: 0,
                    axisLabel: {
                        formatter: '{value}秒'
                    }
                },
                series: [{
                    data: [],
                    type: 'line',
                    smooth: true
                }],
                graphic: [{
                    type: 'text',
                    left: 'center',
                    top: 'middle',
                    style: {
                        text: '暂无训练数据\n请开始训练',
                        fontSize: 16,
                        fontWeight: 'bold',
                        fill: '#999'
                    }
                }]
            }, true); // true 表示不合并选项，完全替换

            console.log("训练图表已重置为运行时从0开始");

        } catch (error) {
            console.error("重置图表时出错:", error);
            // 如果重置失败，重新初始化图表
            reinitializeChart();
        }
    }

    function reinitializeChart() {
        try {
            const chartElement = document.getElementById('trainingChart');
            if (!chartElement) {
                console.error("图表容器未找到");
                return;
            }

            if (typeof trainingChart !== 'undefined' && trainingChart) {
                trainingChart.dispose();
            }

            trainingChart = echarts.init(chartElement);

            const option = {
                title: {
                    text: '训练误差 - 运行时曲线',
                    left: 'center',
                    textStyle: {
                        fontSize: 18,
                        fontWeight: 'bold',
                        color: '#333'
                    }
                },
                tooltip: {
                    trigger: 'axis',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    borderColor: '#ddd',
                    borderWidth: 1,
                    textStyle: {
                        color: '#333'
                    },
                    formatter: function (params) {
                        if (!params || params.length === 0) return '';

                        const point = params[0];
                        const runtimeSeconds = point.value[0];
                        const error = point.value[1];
                        const epoch = point.value[2];

                        let timeFormat = '';
                        if (runtimeSeconds < 60) {
                            timeFormat = `${runtimeSeconds.toFixed(1)}秒`;
                        } else if (runtimeSeconds < 3600) {
                            const minutes = Math.floor(runtimeSeconds / 60);
                            const seconds = (runtimeSeconds % 60).toFixed(1);
                            timeFormat = `${minutes}分${seconds}秒`;
                        } else {
                            const hours = Math.floor(runtimeSeconds / 3600);
                            const minutes = Math.floor((runtimeSeconds % 3600) / 60);
                            timeFormat = `${hours}小时${minutes}分`;
                        }

                        return `
                        <div style="font-weight: bold; margin-bottom: 8px;">训练进度</div>
                        <div>⏱️ 运行时长: <b>${timeFormat}</b></div>
                        <div>📊 训练轮次: <b>${epoch}</b></div>
                        <div>📈 当前误差: <b>${typeof error === 'number' ? error.toFixed(6) : error}</b></div>
                    `;
                    }
                },
                grid: {
                    left: '10%',
                    right: '8%',
                    bottom: '15%',
                    top: '15%',
                    containLabel: true
                },
                xAxis: {
                    type: 'value',
                    name: '运行时长 (秒)',
                    nameLocation: 'middle',
                    nameGap: 40,
                    nameTextStyle: {
                        fontSize: 14,
                        fontWeight: 'bold',
                        color: '#555'
                    },
                    min: 0,
                    axisLabel: {
                        formatter: '{value}秒',
                        color: '#666',
                        fontSize: 12
                    },
                    axisLine: {
                        lineStyle: {
                            color: '#999',
                            width: 1
                        }
                    },
                    splitLine: {
                        show: true,
                        lineStyle: {
                            type: 'dashed',
                            color: '#e8e8e8'
                        }
                    }
                },
                yAxis: {
                    type: 'value',
                    name: '误差值',
                    nameLocation: 'middle',
                    nameGap: 50,
                    nameTextStyle: {
                        fontSize: 14,
                        fontWeight: 'bold',
                        color: '#555'
                    },
                    scale: true,
                    axisLabel: {
                        formatter: function (value) {
                            if (value < 0.01) {
                                return value.toExponential(2);
                            }
                            return value.toFixed(4);
                        },
                        color: '#666',
                        fontSize: 12
                    },
                    splitLine: {
                        show: true,
                        lineStyle: {
                            type: 'dashed',
                            color: '#e0e0e0'
                        }
                    }
                },
                series: [{
                    name: '训练误差',
                    type: 'line',
                    data: [],
                    smooth: 0.3,
                    symbol: 'circle',
                    symbolSize: 8,
                    itemStyle: {
                        color: '#1890ff',
                        borderColor: '#fff',
                        borderWidth: 1
                    },
                    lineStyle: {
                        color: '#1890ff',
                        width: 3,
                        shadowBlur: 10,
                        shadowColor: 'rgba(24, 144, 255, 0.3)'
                    },
                    areaStyle: {
                        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{
                            offset: 0,
                            color: 'rgba(24, 144, 255, 0.3)'
                        }, {
                            offset: 1,
                            color: 'rgba(24, 144, 255, 0.05)'
                        }])
                    }
                }],
                dataZoom: [
                    {
                        type: 'inside',
                        xAxisIndex: 0,
                        start: 0,
                        end: 100
                    },
                    {
                        type: 'slider',
                        show: true,
                        xAxisIndex: 0,
                        start: 0,
                        end: 100,
                        bottom: 25,
                        height: 20,
                        borderColor: '#ddd',
                        fillerColor: 'rgba(24, 144, 255, 0.1)',
                        handleStyle: {
                            color: '#1890ff',
                            borderColor: '#1890ff'
                        }
                    }
                ]
            };

            trainingChart.setOption(option);
            console.log("运行时长图表（从0开始）初始化完成");

        } catch (error) {
            console.error("图表初始化失败:", error);
        }
    }

    function updateTimeErrorChart(response) {
        if (!response || !response.data || response.data.length === 0) {
            console.warn("图表数据为空");
            if (typeof trainingChart !== 'undefined' && trainingChart) {
                trainingChart.setOption({
                    graphic: [{
                        type: 'text',
                        left: 'center',
                        top: 'middle',
                        style: {
                            text: '暂无训练数据\n请开始训练',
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
        console.log("📊 图表原始数据:", chartData);

        // 过滤出有 training_duration 的数据点（训练阶段的数据）
        const trainingData = chartData.filter(item =>
            item.training_duration !== undefined &&
            item.training_duration !== null &&
            item.status !== 'loading_data' &&
            item.status !== 'preparing'
        );

        console.log("🔍 训练阶段数据数量:", trainingData.length);

        if (trainingData.length === 0) {
            console.warn("没有训练阶段的数据");
            return;
        }

        // 按时间戳排序
        const sortedData = trainingData.slice().sort((a, b) => {
            return (a.timestamp || 0) - (b.timestamp || 0);
        });

        // 转换为前端使用的数据格式
        let runtimeData = sortedData.map((item, index) => {
            const runtimeSeconds = item.training_duration || 0;
            let errorValue = 0;
            if (item.error !== undefined) {
                errorValue = typeof item.error === 'number' ? item.error : parseFloat(item.error) || 0;
            }
            const epoch = item.epoch || index + 1;
            const status = item.status || 'training';
            return {
                runtime: runtimeSeconds,
                error: errorValue,
                epoch: epoch,
                status: status,
                originalTimestamp: item.timestamp,
                timeStr: item.time_str || new Date(item.timestamp * 1000).toLocaleTimeString()
            };
        });

        // 确保图表从 (0,0) 开始
        if (runtimeData.length > 0 && runtimeData[0].runtime > 0) {
            runtimeData.unshift({
                runtime: 0,
                error: 0,
                epoch: 0,
                status: 'training_started'
            });
            console.log("已插入起点 (0,0) 确保图表从0开始");
        }

        console.log("📈 训练时长数据（秒）:", runtimeData);

        // 准备 ECharts 数据格式 [运行时间, 误差值, 轮次, 状态]
        const chartSeriesData = runtimeData.map(item => [
            item.runtime,
            item.error,
            item.epoch,
            item.status
        ]);

        // 计算最大运行时间（秒），用于 x 轴范围
        const maxRuntime = runtimeData.length > 0 ? runtimeData[runtimeData.length - 1].runtime : 0;
        const xAxisMax = Math.ceil(maxRuntime / 5) * 5 || 60;

        // 构建图表配置
        const option = {
            title: {
                text: '训练误差 - 训练时长曲线',
                left: 'center',
                textStyle: {
                    fontSize: 18,
                    fontWeight: 'bold',
                    color: '#333'
                }
            },
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderColor: '#ddd',
                borderWidth: 1,
                textStyle: {
                    color: '#333'
                },
                formatter: function (params) {
                    if (!params || params.length === 0) return '';
                    const point = params[0];
                    const runtimeSeconds = point.value[0]; // 训练时长（秒）
                    const error = point.value[1];
                    const epoch = point.value[2];
                    const status = point.value[3];

                    // 将秒转换为友好的时间格式
                    let timeFormat = '';
                    if (runtimeSeconds < 60) {
                        timeFormat = `${runtimeSeconds.toFixed(1)}秒`;
                    } else if (runtimeSeconds < 3600) {
                        const minutes = Math.floor(runtimeSeconds / 60);
                        const seconds = (runtimeSeconds % 60).toFixed(1);
                        timeFormat = `${minutes}分${seconds}秒`;
                    } else {
                        const hours = Math.floor(runtimeSeconds / 3600);
                        const minutes = Math.floor((runtimeSeconds % 3600) / 60);
                        timeFormat = `${hours}小时${minutes}分`;
                    }

                    // 构建 tooltip HTML
                    let html = `<div style="font-weight: bold; margin-bottom: 8px; color: #1890ff;">训练进度详情</div>`;
                    html += `<div style="margin: 3px 0;"><span style="color: #666;">⏱️ 训练时长:</span> <b style="color: #1890ff;">${timeFormat}</b></div>`;
                    html += `<div style="margin: 3px 0;"><span style="color: #666;">📊 训练轮次:</span> <b style="color: #722ed1;">${epoch}</b></div>`;
                    html += `<div style="margin: 3px 0;"><span style="color: #666;">📈 当前误差:</span> <b style="color: ${error > 0.1 ? '#f5222d' : '#52c41a'};">${typeof error === 'number' ? error.toFixed(6) : error}</b></div>`;
                    html += `<div style="margin: 3px 0;"><span style="color: #666;">📋 训练状态:</span> <b style="color: ${getStatusColor(status)};">${getStatusText(status)}</b></div>`;
                    return html;
                }
            },
            grid: {
                left: '10%',
                right: '8%',
                bottom: '15%',
                top: '12%',
                containLabel: true
            },
            xAxis: {
                type: 'value',
                name: '训练时长 (秒)',
                nameLocation: 'middle',
                nameGap: 40,
                nameTextStyle: {
                    fontSize: 14,
                    fontWeight: 'bold',
                    color: '#555'
                },
                min: 0,
                max: xAxisMax,
                axisLabel: {
                    formatter: function (value) {
                        if (value < 60) return value.toFixed(0) + '秒';
                        if (value < 3600) {
                            const minutes = Math.floor(value / 60);
                            const seconds = Math.floor(value % 60);
                            return minutes + '分' + (seconds > 0 ? seconds + '秒' : '');
                        }
                        const hours = Math.floor(value / 3600);
                        const minutes = Math.floor((value % 3600) / 60);
                        return hours + '小时' + minutes + '分';
                    },
                    color: '#666',
                    fontSize: 12
                },
                axisLine: {
                    lineStyle: {color: '#999', width: 1}
                },
                splitLine: {
                    show: true,
                    lineStyle: {type: 'dashed', color: '#e8e8e8'}
                }
            },
            yAxis: {
                type: 'value',
                name: '误差值',
                nameLocation: 'middle',
                nameGap: 50,
                nameTextStyle: {
                    fontSize: 14,
                    fontWeight: 'bold',
                    color: '#555'
                },
                scale: true,
                axisLabel: {
                    formatter: function (value) {
                        if (value < 0.01) return value.toExponential(2);
                        return value.toFixed(4);
                    },
                    color: '#666',
                    fontSize: 12
                },
                axisLine: {
                    lineStyle: {color: '#999', width: 1}
                },
                splitLine: {
                    show: true,
                    lineStyle: {type: 'dashed', color: '#e0e0e0'}
                }
            },
            series: [{
                name: '训练误差',
                type: 'line',
                data: chartSeriesData,
                smooth: 0.3,
                symbol: 'circle',
                symbolSize: function (value) {
                    const status = value[3];
                    if (status === 'completed' || status === 'failed' || status === 'training_started') return 12;
                    return 8;
                },
                itemStyle: {
                    color: function (params) {
                        const status = params.value[3];
                        switch (status) {
                            case 'completed':
                                return '#52c41a';
                            case 'failed':
                                return '#f5222d';
                            case 'training_started':
                                return '#fa8c16';
                            default:
                                return '#1890ff';
                        }
                    },
                    borderColor: '#fff',
                    borderWidth: 1
                },
                lineStyle: {
                    color: '#1890ff',
                    width: 3,
                    shadowBlur: 10,
                    shadowColor: 'rgba(24, 144, 255, 0.3)'
                },
                areaStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        {offset: 0, color: 'rgba(24, 144, 255, 0.3)'},
                        {offset: 1, color: 'rgba(24, 144, 255, 0.05)'}
                    ])
                },
                emphasis: {
                    itemStyle: {
                        color: '#ff4d4f',
                        borderColor: '#fff',
                        borderWidth: 2,
                        shadowBlur: 15,
                        shadowColor: 'rgba(255, 77, 79, 0.5)'
                    }
                }
            }],
            dataZoom: [
                {type: 'inside', xAxisIndex: 0, start: 0, end: 100},
                {
                    type: 'slider',
                    show: true,
                    xAxisIndex: 0,
                    start: 0,
                    end: 100,
                    bottom: 25,
                    height: 20,
                    borderColor: '#ddd',
                    fillerColor: 'rgba(24, 144, 255, 0.1)',
                    handleStyle: {color: '#1890ff', borderColor: '#1890ff'}
                }
            ]
        };

        // 更新图表
        if (typeof trainingChart !== 'undefined' && trainingChart) {
            try {
                // 清除之前可能存在的图形提示（如“暂无数据”）
                option.graphic = [];
                trainingChart.setOption(option, true);
                console.log("✅ 训练时长图表更新成功");
            } catch (error) {
                console.error("❌ 图表更新失败:", error);
            }
        }
    }

// 辅助函数（如果 main.js 中没有，需要添加）
    function getStatusColor(status) {
        switch (status) {
            case 'completed':
                return '#52c41a';
            case 'failed':
                return '#f5222d';
            case 'training_started':
                return '#fa8c16';
            default:
                return '#1890ff';
        }
    }


//================= State =================
    function resetTrainingState() {
        console.log("重置训练状态");

        // 隐藏完成消息
        hideCompleteMessage();

        // 停止所有计时器和监控
        stopAllTimers();
        stopPhaseMonitoring();

        // 停止进度更新定时器
        if (window.progressUpdateInterval) {
            clearInterval(window.progressUpdateInterval);
            window.progressUpdateInterval = null;
        }

        // 重置计时器显示
        initializeTimers();

        // 重置训练表单
        resetTrainingForm();

        // 重置图表
        resetTrainingChart();

        // 重置进度条
        resetProgressBars();

        // 清空训练历史
        clearTrainingHistory();

        // 重置训练阶段
        resetTrainingPhase();

        // 重置当前阶段变量
        currentPhase = TRAINING_PHASES.NOT_STARTED;

        // 重置音效标记
        window.hasPlayedCompletionSound = false;

        // 清除可能存在的定时器
        if (window.trainingCheckInterval) {
            clearInterval(window.trainingCheckInterval);
            window.trainingCheckInterval = null;
        }
    }

//================= PhaseMonitoring =================
    function startPhaseMonitoring() {
        // 防御性检查：确保 phaseCheckInterval 未被占用
        if (phaseCheckInterval) {
            clearInterval(phaseCheckInterval);
            phaseCheckInterval = null;
        }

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
        // 如果训练已经完成，不再检查
        if (currentPhase === TRAINING_PHASES.COMPLETED || currentPhase === TRAINING_PHASES.FAILED) {
            return;
        }

        // 1. 先获取阶段状态
        $.ajax({
            url: 'getTrainingPhase.jsp',
            method: 'GET',
            dataType: 'json',
            success: function (response) {
                const phase = response.phase;
                console.log("当前训练阶段:", phase);

                // 如果阶段已经是完成或失败，且当前阶段不是完成或失败，才处理
                if ((phase === TRAINING_PHASES.COMPLETED || phase === TRAINING_PHASES.FAILED) &&
                    currentPhase !== phase) {

                    console.log("训练最终状态变化: " + currentPhase + " -> " + phase);
                    handlePhaseChange(phase);

                    // 停止监控
                    stopAllTimers();
                    stopPhaseMonitoring();

                    return;
                }

                // 2. 再获取进度数据（顺序执行）
                $.ajax({
                    url: 'getTrainingProgress.jsp',
                    dataType: 'json',
                    success: function (progressResponse) {
                        debugTrainingData(progressResponse);

                        // 3. 处理阶段变化
                        if (phase !== currentPhase) {
                            console.log("状态变更: " + currentPhase + " -> " + phase);
                            handlePhaseChange(phase);
                        }

                        // 4. 更新UI
                        viewTrainingResults();

                        // 如果是训练阶段，更新进度
                        if (phase === TRAINING_PHASES.TRAINING) {
                            updateTrainingProgress(progressResponse.data[progressResponse.data.length - 1] || {});
                        }
                    },
                    error: function () {
                        // 错误处理
                        console.error("获取进度数据失败");
                    }
                });
            },
            error: function () {
                console.error("获取训练阶段失败");
            }
        });
    }

    function resetTrainingPhase() {
        currentPhase = TRAINING_PHASES.NOT_STARTED;
        updatePhaseDisplay();

        // 显示数据加载和训练区域
        $('#dataLoadingSection').show();
        $('#trainingSection').show();

        // 重置状态文本
        $('#trainingStatus').text('等待开始...').css('color', '#007bff');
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
                // 如果之前是 loading_data，停止数据加载计时，启动训练计时
                if (oldPhase === TRAINING_PHASES.LOADING_DATA) {
                    stopDataLoadingTimer();
                    startTrainingTimer();
                    $('#dataLoadingSection').hide();
                    $('#trainingSection').show();
                } else if (oldPhase === TRAINING_PHASES.NOT_STARTED) {
                    // 直接从 NOT_STARTED 进入 TRAINING（理论上不会发生，但保留）
                    startTrainingTimer();
                    $('#trainingSection').show();
                }
                break;
            case TRAINING_PHASES.COMPLETED:
            case TRAINING_PHASES.FAILED:
                stopAllTimers();
                stopPhaseMonitoring();
                updateTimerDisplay();
                if (newPhase === TRAINING_PHASES.COMPLETED) {
                    showTrainingCompleteMessage();
                }
                break;
        }
        updatePhaseDisplay();
    }

    function updatePhaseDisplay() {
        let statusText = 'preparing...';
        let dataLoadingStatus = 'preparing...';

        switch (currentPhase) {
            case TRAINING_PHASES.NOT_STARTED:
                statusText = 'Waiting to start...';
                dataLoadingStatus = 'Waiting to start';
                $('#dataLoadingSection').hide();
                $('#trainingSection').hide();
                break;
            case TRAINING_PHASES.LOADING_DATA:
                statusText = 'Loading data...';
                dataLoadingStatus = 'Loading data';
                $('#dataLoadingSection').show();
                $('#trainingSection').hide();
                break;
            case TRAINING_PHASES.TRAINING:
                statusText = 'Training...';
                dataLoadingStatus = 'Data loaded';
                $('#dataLoadingSection').show();
                $('#trainingSection').show();
                break;
            case TRAINING_PHASES.COMPLETED:
                statusText = 'Training completed';
                dataLoadingStatus = 'Data loaded';
                $('#dataLoadingSection').show();
                $('#trainingSection').show();
                break;
            case TRAINING_PHASES.FAILED:
                statusText = 'Training failed';
                dataLoadingStatus = 'Data loaded';
                $('#dataLoadingSection').show();
                $('#trainingSection').show();
                break;
        }

        $('#trainingStatus').text(statusText);
        $('#dataLoadingStatus').text(dataLoadingStatus);
    }

//================= DirectorySelect =================
    let currentTrainingPath = '/user';
    let selectedTrainingPath = '';

    function navigateToParent() {
        const parentPath = getParentPath(currentTrainingPath);
        loadDirectorySelector(parentPath);
    }

// 获取父级路径
    function getParentPath(path) {
        if (path === '/user') return '/user';

        const parts = path.split('/').filter(Boolean);
        parts.pop();

        if (parts.length === 0) return '/user';
        return '/' + parts.join('/');
    }

    function loadDirectorySelector(path) {
        if (!path)
            path = '/user';
        currentTrainingPath = path;

        console.log('正在加载目录:', path); // 调试信息

        const xhr = new XMLHttpRequest();
        const url = 'fileSelecting.jsp?current_path=' + encodeURIComponent(path);
        xhr.open('GET', url, true);
        xhr.onreadystatechange = function () {
            if (xhr.readyState === 4) {
                console.log('请求状态:', xhr.status, '路径:', path); // 调试信息
                if (xhr.status === 200) {
                    const element = document.getElementById("trainingDirectoryContainer");
                    if (element) {
                        element.innerHTML = xhr.responseText;
                        console.log('目录加载成功，响应长度:', xhr.responseText.length); // 调试信息
                    } else {
                        console.error("元素未找到: trainingDirectoryContainer");
                    }
                    updateTrainingBreadcrumb();
                    attachDirectoryEvents();
                } else {
                    console.error('加载目录失败，状态码:', xhr.status);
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

        // 添加返回上级按钮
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

    function attachDirectoryEvents() {
        const selectableItems = document.querySelectorAll('#trainingDirectoryContainer .selectable-item');
        console.log('找到可选项数量:', selectableItems.length);

        selectableItems.forEach(item => {
            item.addEventListener('click', function (event) {
                const path = this.getAttribute('data-path');
                const type = this.getAttribute('data-type');
                console.log('点击项目:', path, '类型:', type);

                if (type === 'directory') {
                    // 目录：进入目录并选中
                    selectTrainingDirectory(path, event);
                } else {
                    // 文件：只选中，不进入
                    selectTrainingFile(path, event);
                }
            });
        });
    }

    function selectTrainingDirectory(path, event) {
        // 选择目录（进入目录并选中）
        selectedTrainingPath = path;
        document.getElementById('selectedDataPath').value = path;

        // 更新当前路径并加载该目录的内容
        currentTrainingPath = path;
        loadDirectorySelector(path);

        // 高亮显示
        highlightSelectedItem(event.target);

        // 显示选择信息
        const selectionInfo = document.getElementById('trainingSelectionInfo');
        if (selectionInfo) {
            selectionInfo.innerHTML = '已选择数据目录: ' + path;
            selectionInfo.style.display = 'block';
        }

        console.log('进入目录:', path);
    }

    function selectTrainingFile(path, event) {
        // 选择文件（只选中，不进入目录）
        selectedTrainingPath = path;
        document.getElementById('selectedDataPath').value = path;

        // 高亮显示
        highlightSelectedItem(event.target);

        // 显示选择信息
        const selectionInfo = document.getElementById('trainingSelectionInfo');
        if (selectionInfo) {
            selectionInfo.innerHTML = '已选择数据文件: ' + path;
            selectionInfo.style.display = 'block';
        }

        console.log('选择文件:', path);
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

//================= Progress =================
    function updateDataLoadingProgress(data) {
        const progressPercent = data.progress_percent || 0;
        const statusText = data.status || 'loading_data';

        console.log(`数据加载进度: ${progressPercent}% (状态: ${statusText})`);

        // 更新进度条
        $('#dataLoadingProgressBar').css('width', progressPercent + '%');
        $('#dataLoadingProgressText').text(`数据加载进度: ${progressPercent}%`);

        // 根据状态设置颜色
        if (progressPercent < 30) {
            $('#dataLoadingProgressBar').css('background', '#17a2b8'); // 蓝色
        } else if (progressPercent < 70) {
            $('#dataLoadingProgressBar').css('background', '#ffc107'); // 黄色
        } else {
            $('#dataLoadingProgressBar').css('background', '#28a745'); // 绿色
        }

        // 如果数据加载完成
        if (progressPercent >= 100 || statusText === 'training_started') {
            console.log('数据加载完成，切换到训练阶段');

            // 停止数据加载计时器
            stopDataLoadingTimer();

            // 开始训练计时器
            startTrainingTimer();

            // 显示训练区域，隐藏数据加载区域
            $('#dataLoadingSection').hide();
            $('#trainingSection').show();
        }
    }

    function updateTrainingProgress(data) {
        const progressPercent = data.progress_percent || 0;
        const epoch = data.epoch || 0;
        const maxEpochs = data.max_epochs || localStorage.getItem('maxIter') || 32; // 优先使用后端返回的
        const error = data.error || 0;

        console.log(`训练进度: ${progressPercent}%, 轮次: ${epoch}/${maxEpochs}, 误差: ${error}`);

        // 更新进度条
        $('#trainingProgressBar').css('width', progressPercent + '%');
        $('#trainingProgressText').text(`训练进度: ${progressPercent}%`);

        // 更新Epoch显示
        $('#currentEpoch').text(epoch);
        $('#maxEpochs').text(maxEpochs);
        $('#currentError').text(error.toFixed(4));

        // 根据进度设置颜色
        if (progressPercent < 30) {
            $('#trainingProgressBar').css('background', '#dc3545'); // 红色
        } else if (progressPercent < 70) {
            $('#trainingProgressBar').css('background', '#ffc107'); // 黄色
        } else {
            $('#trainingProgressBar').css('background', '#28a745'); // 绿色
        }

        // 如果训练完成
        if (progressPercent >= 100 && epoch >= maxEpochs) {
            console.log('训练完成');
            currentPhase = TRAINING_PHASES.COMPLETED;

            // 停止训练计时器
            stopTrainingTimer();

            // 显示完成消息
            showTrainingCompleteMessage();

            // 停止进度更新
            stopPhaseMonitoring();
        }
    }

    function updateProgressDisplay(allData) {
        if (!allData || allData.length === 0) return;

        const latestData = allData[allData.length - 1];
        const status = latestData.status;

        // 根据状态更新不同的UI元素
        switch (status) {
            case 'loading_data':
                updateDataLoadingProgress(latestData);
                break;
            case 'training':
            case 'training_started':
                updateTrainingProgress(latestData);
                break;
            case 'completed':
                showTrainingCompleteMessage();
                break;
            case 'failed':
                showTrainingFailed();
                break;
        }
    }

    function showTrainingFailed() {
        console.log('训练失败');
        currentPhase = TRAINING_PHASES.FAILED;

        // 停止所有计时器
        stopAllTimers();

        // 更新UI显示
        $('#trainingStatus').text('训练失败').css('color', '#dc3545');
        $('#dataLoadingStatus').text('数据加载完成');

        // 显示失败消息
        const failMessage = `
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
                <div>
                    <h4 style="margin: 0 0 10px 0; color: #721c24;">训练失败</h4>
                    <div style="font-size: 14px;">
                        训练过程中出现错误，请检查：
                        <ul style="margin: 10px 0 0 20px;">
                            <li>数据路径是否正确</li>
                            <li>数据格式是否符合要求</li>
                            <li>网络连接是否正常</li>
                            <li>服务器日志中的详细错误信息</li>
                        </ul>
                    </div>
                </div>
            </div>
            
            <!-- 操作按钮 -->
            <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #f1aeb5; display: flex; gap: 10px;">
                <button onclick="retryTraining()" style="
                    background: #dc3545;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                ">🔄 重新尝试</button>
                
                <button onclick="hideFailedMessage()" style="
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

        // 插入失败消息
        const progressContainer = $('#progressContainer');
        if ($('#trainingFailedAlert').length === 0) {
            progressContainer.append(failMessage);
        }

        // 播放失败音效
        playFailureSound();
    }

    function resetProgressBars() {
        $('#dataLoadingProgressBar').css('width', '0%');
        $('#trainingProgressBar').css('width', '0%');
        $('#dataLoadingProgressText').text('数据加载进度: 0%');
        $('#trainingProgressText').text('训练进度: 0%');

        // 重置颜色
        $('#dataLoadingProgressBar').css('background', '#17a2b8');
        $('#trainingProgressBar').css('background', '#28a745');
    }


//================= Data =================
    function updateData() {
        // 检查训练状态
        if (currentPhase === TRAINING_PHASES.COMPLETED ||
            currentPhase === TRAINING_PHASES.FAILED) {
            console.log("训练已完成，停止进度更新");
            if (window.progressUpdateInterval) {
                clearInterval(window.progressUpdateInterval);
                window.progressUpdateInterval = null;
            }
            return;
        }

        $.ajax({
            url: 'getTrainingProgress.jsp',
            dataType: 'json',
            success: function (response) {
                console.log("🔄 收到进度数据响应:", response);

                // 添加调试信息
                debugTrainingData(response);

                if (!response.data || response.data.length === 0) {
                    console.log("暂无训练数据");
                    // 显示提示信息
                    if (typeof trainingChart !== 'undefined' && trainingChart) {
                        trainingChart.setOption({
                            graphic: [{
                                type: 'text',
                                left: 'center',
                                top: 'middle',
                                style: {
                                    text: '等待训练数据...',
                                    fontSize: 16,
                                    fontWeight: 'bold',
                                    fill: '#999'
                                }
                            }]
                        }, true);
                    }
                    return;
                }

                // 获取所有有效训练数据
                const trainingData = response.data;
                console.log("📊 处理前数据数量:", trainingData.length);

                updateTimeErrorChart(response);

                updateProgressDisplay(trainingData);
            },
            error: function (xhr, status, error) {
                console.error("获取进度失败: " + error);
                debugTrainingData({error: error, status: status});
            }
        });
    }

    function clearTrainingHistory() {
        // 这里可以调用后端的清空历史接口（如果有的话）
        console.log("清空训练历史");
    }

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
            window.hasPlayedCompletionSound = true; // 标记音效已播放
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

        // 更新图表区域显示完成状态
        updateChartForCompletion();
    }

    function hideCompleteMessage() {
        const alert = $('#trainingCompleteAlert');
        if (alert.length > 0) {
            alert.fadeOut(300, function () {
                $(this).remove();
                // 重置音效标记，允许下次训练完成时播放
                window.hasPlayedCompletionSound = false;
            });
        }
    }

    function hideFailedMessage() {
        $('#trainingFailedAlert').fadeOut(300, function () {
            $(this).remove();
        });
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
            animation: slideInRight 0.3s ease-out;
        ">
            <span style="font-size: 20px;">✅</span>
            <div>
                <div style="font-weight: bold;">重置成功</div>
                <div style="font-size: 12px; opacity: 0.9;">可以开始新的训练了</div>
            </div>
        </div>
    `;

        $('body').append(messageHtml);

        // 3秒后自动消失
        setTimeout(() => {
            $('#resetSuccessMessage').fadeOut(300, function () {
                $(this).remove();
            });
        }, 3000);
    }

    function updateChartForCompletion() {
        if (typeof trainingChart !== 'undefined' && trainingChart) {
            // 获取当前选项
            const option = trainingChart.getOption();

            // 添加完成标记
            option.graphic = option.graphic || [];
            option.graphic.push({
                type: 'text',
                left: 'center',
                top: 'middle',
                style: {
                    text: '训练完成',
                    fontSize: 20,
                    fontWeight: 'bold',
                    fill: '#28a745'
                },
                z: 100
            });

            trainingChart.setOption(option);
        }
    }

    function viewTrainingResults() {
        console.log("查看训练详细结果");

        // 获取训练历史数据
        $.ajax({
            url: 'getTrainingProgress.jsp',
            dataType: 'json',
            success: function (response) {
                // 添加调试信息
                debugTrainingData(response);

                if (response.data && response.data.length > 0) {
                    const lastData = response.data[response.data.length - 1]; // 获取最新的一条记录

                    // 更新数据加载进度
                    if (lastData.data_loading_completed) {
                        $("#dataLoadingProgressBar").css("width", "100%");
                        $("#dataLoadingProgressText").text("数据加载进度: 100%");
                    }

                    // 更新训练进度条 (解决你说的 61% 问题)
                    if (lastData.progress_percent !== undefined) {
                        $("#trainingProgressBar").css("width", lastData.progress_percent + "%");
                        $("#trainingProgressText").text("训练进度: " + lastData.progress_percent + "%");
                    }

                    // 更新时间误差图表 - 修复：传递整个response对象
                    updateTimeErrorChart(response);
                }
            },
            error: function (xhr, status, error) {
                console.error("获取训练结果失败: " + error);
                alert('获取训练结果失败，请稍后重试');
            }
        });
    }

    function getStatusText(status) {
        const statusMap = {
            'loading_data': '加载数据中',
            'training_started': '训练开始',
            'training': '训练中',
            'completed': '已完成',
            'failed': '失败',
            'not_started': '未开始'
        };
        return statusMap[status] || status;
    }

    function exportTrainingData(fromModal = false) {
        console.log("导出训练数据");

        // 获取训练数据
        $.ajax({
            url: 'getTrainingProgress.jsp',
            dataType: 'json',
            success: function (response) {
                if (!response.data || response.data.length === 0) {
                    alert('暂无训练数据可导出');
                    return;
                }

                // 准备导出数据
                const exportData = prepareExportData(response.data);

                // 创建并下载文件
                downloadExportFile(exportData);

                if (!fromModal) {
                    alert('训练数据导出成功！');
                }
            },
            error: function (xhr, status, error) {
                console.error("获取训练数据失败: " + error);
                alert('导出训练数据失败，请稍后重试');
            }
        });
    }

    function prepareExportData(trainingData) {
        const headers = ['Epoch', 'Error', 'Timestamp', 'Time', 'Progress_Percent', 'Status', 'Training_Duration', 'Data_Loading_Duration'];

        // 转换数据为CSV格式
        const csvRows = [headers.join(',')];

        trainingData.forEach(item => {
            const timeStr = item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : '';
            const row = [
                item.epoch || '',
                item.error || '',
                item.timestamp || '',
                timeStr,
                item.progress_percent || '',
                item.status || '',
                item.training_duration || '',
                item.data_loading_duration || ''
            ];
            csvRows.push(row.join(','));
        });

        return csvRows.join('\n');
    }

    function downloadExportFile(csvData) {
        // 创建Blob对象
        const blob = new Blob([csvData], {type: 'text/csv;charset=utf-8;'});

        // 创建下载链接
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        // 设置下载属性
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        link.setAttribute('href', url);
        link.setAttribute('download', `training_time_error_data_${timestamp}.csv`);
        link.style.visibility = 'hidden';

        // 触发下载
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // 清理URL
        setTimeout(() => URL.revokeObjectURL(url), 100);
    }

    function playCompletionSound() {
        // 检查是否已经播放过
        if (window.hasPlayedCompletionSound) {
            console.log("完成音效已播放过，跳过");
            return;
        }

        try {
            // 使用最简单的提示音，只播放0.2秒
            if (window.AudioContext || window.webkitAudioContext) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                const audioCtx = new AudioContext();
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();

                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);

                // 设置简短音效
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
                gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);

                // 关键：立即淡出，只播放0.2秒
                gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);

                oscillator.start();
                oscillator.stop(audioCtx.currentTime + 0.2); // 确保停止

                // 标记音效已播放
                window.hasPlayedCompletionSound = true;

                // 自动关闭音频上下文
                setTimeout(() => {
                    if (audioCtx.state !== 'closed') {
                        audioCtx.close();
                    }
                }, 300);

                console.log("训练完成音效播放一次（0.2秒）");
                return;
            }
        } catch (error) {
            console.warn("音效播放失败，使用简单通知:", error);
        }

        // 如果Web Audio失败，使用系统通知
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('训练完成');
        }

        // 标记音效已播放
        window.hasPlayedCompletionSound = true;
    }

    function playFailureSound() {
        try {
            if (window.AudioContext || window.webkitAudioContext) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                const audioCtx = new AudioContext();
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();

                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);

                // 设置简短的低音音效
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(400, audioCtx.currentTime);
                gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);

                // 快速淡出
                gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);

                oscillator.start();
                oscillator.stop(audioCtx.currentTime + 0.3);

                setTimeout(() => {
                    if (audioCtx.state !== 'closed') {
                        audioCtx.close();
                    }
                }, 400);

                console.log("训练失败音效播放");
            }
        } catch (error) {
            console.warn("失败音效播放失败:", error);
        }
    }


//================= Debug =================
    function debugTrainingData(response) {
        const timestamp = new Date().toLocaleTimeString();
        console.group(`[${timestamp}] trainDataDebugMessage`);

        console.trace("Tracing");

        if (response.error) {
            console.error("error:", response.error);
        }

        if (response.data) {
            console.log("responseDataStructure:", response);
            console.log("dataNum:", response.data.length);

            if (response.data.length > 0) {
                const lastData = response.data[response.data.length - 1];
                console.log("lastDataDetails:", lastData);

                console.log("timeCheck:", {
                    hasTimestamp: 'timestamp' in lastData,
                    timestampValue: lastData.timestamp,
                    timeString: lastData.timestamp ? new Date(lastData.timestamp).toLocaleTimeString() : 'N/A',
                    hasEpochField: 'epoch' in lastData,
                    epochValue: lastData.epoch,
                    hasErrorField: 'error' in lastData,
                    errorValue: lastData.error
                });

                console.log("time-error-sequence:",
                    response.data.map(item => ({
                        time: item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : 'N/A',
                        error: item.error,
                        epoch: item.epoch
                    }))
                );
            }
        } else {
            console.warn("response not include data:", response);
        }

        console.groupEnd();
        return response;
    }

//================= Train =================
    function startNewTraining() {
        console.log("开始新的训练");

        // 显示确认对话框
        const userConfirmed = confirm('确定要开始新的训练吗？这将重置当前训练状态。');

        if (!userConfirmed) {
            return;
        }

        // 重置训练状态
        resetTrainingState();

        // 隐藏完成消息
        hideCompleteMessage();

        // 重置音效标记
        window.hasPlayedCompletionSound = false;

        // 显示成功消息
        showResetSuccessMessage();
    }

    function resetTrainingForm() {
        $('#selectedDataPath').val('');
        $('#trainingSelectionInfo').hide().html('');
        $('#hidden_layer_sizes').val('3');
        $('#max_iter').val('32');
        $('#learningRate').val('0.01');
        $('#modelType').val('train_cnn_img_classifier');

        // 重置目录选择器到根目录
        loadDirectorySelector('/user');
    }

    function retryTraining() {
        console.log('重新尝试训练');

        // 隐藏失败消息
        hideFailedMessage();

        // 重新开始训练
        startTraining();
    }

    function startTraining() {
        trainingCompletedFlag = false;

        const dataPath = document.getElementById("selectedDataPath").value;
        if (!dataPath) {
            alert("请选择一个数据目录或文件");
            return;
        }
        console.log('选择的目录或文件:', dataPath);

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

        // 安全重置图表
        try {
            resetTrainingChart();
        } catch (error) {
            console.error("重置图表失败:", error);
            reinitializeChart();
        }

        // 初始化计时器和监控
        initializeTimers();
        startPhaseMonitoring();

        fetch("modelTraining.jsp?" + params)
            .then(response => response.text())
            .then(result => {
                alert("训练已开始");

                // 清理之前的定时器（如果存在）
                if (window.progressUpdateInterval) {
                    clearInterval(window.progressUpdateInterval);
                }

                // 开始进度更新，保存定时器引用
                window.progressUpdateInterval = setInterval(updateData, 1000);
            })
            .catch(error => {
                console.error("训练启动失败: ", error);
                alert("训练启动失败: " + error);

                // 训练失败时清理资源
                stopAllTimers();
                stopPhaseMonitoring();
                if (window.progressUpdateInterval) {
                    clearInterval(window.progressUpdateInterval);
                }
            });
    }


// 页面加载完成后延迟初始化图表
    window.onload = function () {
        loadDirectorySelector('/user');

        // 延迟初始化图表，确保DOM完全加载
        setTimeout(() => {
            initializeChart();
        }, 500);

        // 初始化计时器
        initializeTimers();
    };
