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

	try {
		TestWebService t = new TestWebService();
		String phase = t.getApplication().getTrainingPhase();

		JSONObject responseJson = new JSONObject();
		responseJson.put("phase", phase);
		responseJson.put("timestamp", System.currentTimeMillis());

		out.print(responseJson.toString());

	} catch (Exception e) {
		e.printStackTrace();
		JSONObject errorJson = new JSONObject();
		errorJson.put("phase", "error");
		errorJson.put("message", e.getMessage());
		out.print(errorJson.toString());
	}
%>