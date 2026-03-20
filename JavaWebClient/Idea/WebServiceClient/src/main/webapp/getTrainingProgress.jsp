<%@ page language="java"
	import="java.util.*, java.io.*, java.math.BigInteger, java.math.BigDecimal, org.json.JSONObject, org.json.*"
	pageEncoding="utf-8"%>
<%@ page import="com.tmri.tfc.webservice.*"%>
<%
	response.setHeader("X-Content-Type-Options", "nosniff");
	response.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
	response.setHeader("Pragma", "no-cache");
	response.setDateHeader("Expires", 0);
%>
<%
	response.setContentType("application/json");
	response.setCharacterEncoding("UTF-8");
	JSONArray allEpochs = new JSONArray();

	try {
		TestWebService t = new TestWebService();
		String result = t.getApplication().getTrainingProgress();
		System.out.println("获取到的原始数据：" + result);

		JSONArray jsonArrayObj = new JSONArray(result);
		for (int i = 0; i < jsonArrayObj.length(); i++) {
			JSONObject jsonObject = jsonArrayObj.getJSONObject(i);
			JSONObject epochData = new JSONObject();

			// 安全地获取所有字段
			if (jsonObject.has("epoch")) {
				epochData.put("epoch", jsonObject.getInt("epoch"));
			}
			if (jsonObject.has("error")) {
				epochData.put("error", jsonObject.getDouble("error"));
			}
			if (jsonObject.has("max_epochs")) {
				epochData.put("max_epochs", jsonObject.getInt("max_epochs"));
			}
			if (jsonObject.has("progress_percent")) {
				epochData.put("progress_percent", jsonObject.getInt("progress_percent"));
			}
			if (jsonObject.has("status")) {
				epochData.put("status", jsonObject.getString("status"));
			}

			// 只有包含epoch的数据才加入到allEpochs中
			if (jsonObject.has("epoch")) {
				allEpochs.put(epochData);
			}
		}

		JSONObject responseJson = new JSONObject();
		responseJson.put("data", allEpochs);
		out.print(responseJson.toString());

	} catch (Exception e) {
		e.printStackTrace();
		JSONObject errorJson = new JSONObject();
		errorJson.put("status", "error");
		errorJson.put("message", e.getMessage());
		out.print(errorJson.toString());
	}
%>