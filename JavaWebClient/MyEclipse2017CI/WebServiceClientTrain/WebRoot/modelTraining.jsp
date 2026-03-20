<%@ page language="java"
	import="java.util.*, java.io.*, java.math.BigInteger, java.math.BigDecimal"
	pageEncoding="utf-8"%>
<%@ page import="com.tmri.tfc.webservice.*"%>
<%
	response.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
	response.setHeader("Pragma", "no-cache");
	response.setDateHeader("Expires", 0);
	response.setHeader("X-Content-Type-Options", "nosniff");
%>
<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">
<html lang="zh-CN">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>模型训练结果</title>
<script type="text/javascript">
	function showResult(result) {
		alert(result);
		location = "index.jsp";
	}
</script>
<style>
.user-select-none {
	user-select: none;
	-webkit-user-select: none; /* Safari 3+ */
}

.width-stretch {
	width: stretch;
	width: -webkit-fill-available; /* Edge 79+ */
}
</style>
</head>
<body>
	<%
		request.setCharacterEncoding("utf-8");
		final WebService t = new WebService();
		String resultMessage = ""; // 定义在try-catch块外部

		try {
			// 获取参数  
			final String modelType = request.getParameter("modelType");
			final String hiddenLayerSizesStr = request.getParameter("hiddenLayerSizes");
			final String maxIterStr = request.getParameter("maxIter");
			final String learningRateStr = request.getParameter("learningRate"); // 假设学习率是浮点数  
			final String dataPathStr = request.getParameter("dataPath");

			// 将 hiddenLayerSizes 和 maxIter 转换为 BigInteger  
			final BigInteger hiddenLayerSizes = new BigInteger(hiddenLayerSizesStr);
			final BigInteger maxIter = new BigInteger(maxIterStr);

			// 将 learningRate 转换为 BigDecimal  
			final BigDecimal learningRateBigDecimal = new BigDecimal(learningRateStr);

			// 将 BigDecimal 转换为 Float  
			final Float learningRate = learningRateBigDecimal.floatValue(); // 转换为 Float  

			// 调试：打印接收的参数  
			System.out.println("Received parameters:");
			System.out.println("modelType: " + modelType);
			System.out.println("hiddenLayerSizes: " + hiddenLayerSizes);
			System.out.println("maxIter: " + maxIter);
			System.out.println("learningRate: " + learningRate);
			System.out.println("dataPath: " + dataPathStr);

			// 启动异步训练任务
			Thread trainingThread = new Thread(new Runnable() {
				@Override
				public void run() {
					try {
						String trainingResult = t.getApplication().startTraining(modelType, hiddenLayerSizes,
								maxIter, learningRate, dataPathStr);
						System.out.println("Training result: " + trainingResult);
					} catch (Exception e) {
						e.printStackTrace();
					}
				}
			});
			trainingThread.start();

			// 立即返回“训练已开始”的消息
			resultMessage = "训练已开始，请稍后查看进度。";
		} catch (Exception e) {
			resultMessage = "处理参数时发生错误: " + e.getMessage();
		}
	%>
	<script type="text/javascript">
		showResult("<%=resultMessage%>".replace(/\n/g, "\\n"));
	</script>
</body>
</html>