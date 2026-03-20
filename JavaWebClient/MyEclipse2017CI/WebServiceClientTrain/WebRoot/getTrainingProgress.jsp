<%@ page language="java"
         import="java.util.*, java.io.*, org.json.JSONObject, org.json.JSONArray"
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
    JSONArray allEpochs = new JSONArray();

    try {
        WebService t = new WebService();
        String result = t.getApplication().getTrainingProgress();

        if (result != null && !result.trim().isEmpty()) {
            try {
                JSONArray jsonArrayObj = new JSONArray(result);
                for (int i = 0; i < jsonArrayObj.length(); i++) {
                    JSONObject item = jsonArrayObj.getJSONObject(i);
                    JSONObject epochData = new JSONObject();

                    // 安全提取字段，保留原始值，不添加模拟数据
                    epochData.put("epoch", item.optInt("epoch", i+1));
                    epochData.put("error", item.optDouble("error", 0.0));
                    epochData.put("timestamp", item.optLong("timestamp", System.currentTimeMillis()/1000));
                    epochData.put("max_epochs", item.optInt("max_epochs", 1));
                    epochData.put("progress_percent", item.optInt("progress_percent", 0));
                    epochData.put("training_duration", item.optDouble("training_duration", 0.0));
                    epochData.put("data_loading_duration", item.optDouble("data_loading_duration", 0.0));
                    epochData.put("status", item.optString("status", "unknown"));
                    // 可选字段
                    if (item.has("accuracy")) epochData.put("accuracy", item.getDouble("accuracy"));
                    if (item.has("time_str")) epochData.put("time_str", item.getString("time_str"));
                    if (item.has("datetime")) epochData.put("datetime", item.getString("datetime"));

                    allEpochs.put(epochData);
                }
            } catch (Exception jsonError) {
                System.err.println("解析训练数据JSON时出错: " + jsonError.getMessage());
                // 返回空数组
            }
        }

        responseJson.put("data", allEpochs);
        responseJson.put("total", allEpochs.length());
        responseJson.put("status", "success");
        responseJson.put("timestamp", System.currentTimeMillis());

        if (allEpochs.length() > 0) {
            JSONObject latestData = allEpochs.getJSONObject(allEpochs.length() - 1);
            responseJson.put("latest_epoch", latestData.getInt("epoch"));
            responseJson.put("latest_error", latestData.getDouble("error"));
            responseJson.put("latest_progress", latestData.getInt("progress_percent"));
            responseJson.put("latest_status", latestData.getString("status"));
        }

    } catch (Exception e) {
        responseJson.put("data", new JSONArray());
        responseJson.put("total", 0);
        responseJson.put("status", "error");
        responseJson.put("message", e.getMessage());
        responseJson.put("timestamp", System.currentTimeMillis());
        e.printStackTrace();
    }

    out.print(responseJson.toString());
    out.flush();
%>
