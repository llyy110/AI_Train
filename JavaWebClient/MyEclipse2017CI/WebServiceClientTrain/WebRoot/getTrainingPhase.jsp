<%@ page language="java"
         import="java.util.*, java.io.*, org.json.JSONObject"
         pageEncoding="utf-8"%>
<%@ page import="com.tmri.tfc.webservice.*"%>
<%
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    response.setHeader("Pragma", "no-cache");
    response.setDateHeader("Expires", 0);
    response.setContentType("application/json;charset=UTF-8");
    response.setCharacterEncoding("UTF-8");

    JSONObject responseJson = new JSONObject();

    try {
        // 从您的WebService获取训练阶段
        WebService t = new WebService();
        String phase = t.getApplication().getTrainingPhase();

        // 如果获取到的phase为空，设置默认值
        if (phase == null || phase.trim().isEmpty()) {
            phase = "not_started";
        }

        // 构建JSON响应
        responseJson.put("phase", phase);
        responseJson.put("timestamp", System.currentTimeMillis());
        responseJson.put("status", "success");

        // 根据阶段设置额外信息
        if ("loading_data".equals(phase)) {
            responseJson.put("message", "正在加载训练数据");
            responseJson.put("progress", 30); // 示例进度
        } else if ("training".equals(phase)) {
            responseJson.put("message", "正在训练模型");
            responseJson.put("progress", 60); // 示例进度
        } else if ("completed".equals(phase)) {
            responseJson.put("message", "训练已完成");
            responseJson.put("progress", 100);
        } else if ("failed".equals(phase)) {
            responseJson.put("message", "训练失败");
            responseJson.put("progress", 0);
        } else {
            responseJson.put("message", "等待开始训练");
            responseJson.put("progress", 0);
        }

    } catch (Exception e) {
        // 异常处理
        responseJson.put("phase", "error");
        responseJson.put("status", "error");
        responseJson.put("message", e.getMessage());
        responseJson.put("timestamp", System.currentTimeMillis());

        // 打印错误日志到服务器控制台
        System.err.println("获取训练阶段时出错: " + e.getMessage());
        e.printStackTrace();
    }

    // 输出JSON
    out.print(responseJson.toString());
    out.flush();
%>
