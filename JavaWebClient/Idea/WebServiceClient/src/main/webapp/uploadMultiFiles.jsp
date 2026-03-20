<%@ page language="java"
	import="java.util.*, java.io.*, org.apache.commons.fileupload.*, 
            org.apache.commons.fileupload.servlet.*,
            org.apache.commons.fileupload.disk.*,
            com.tmri.tfc.webservice.*, java.net.URLEncoder, org.apache.commons.fileupload.FileItem,
            java.lang.reflect.*"
	pageEncoding="utf-8"%>
<%
	response.setHeader("X-Content-Type-Options", "nosniff");
%>

<%
	request.setCharacterEncoding("utf-8");
	String result = "";
	TestWebService t = new TestWebService();

	// 调试：输出请求基本信息
	out.println("<!-- ========== 调试信息开始 ========== -->");
	out.println("<!-- 请求方法: " + request.getMethod() + " -->");
	out.println("<!-- 内容类型: " + request.getContentType() + " -->");
	out.println("<!-- 内容长度: " + request.getContentLength() + " -->");
	out.println("<!-- 字符编码: " + request.getCharacterEncoding() + " -->");

	// 检查请求是否为多部分请求
	if (!ServletFileUpload.isMultipartContent(request)) {
		result = "错误：请求不是多部分请求";
		out.println("<!-- 错误：请求不是多部分请求 -->");
	} else {
		out.println("<!-- 是多部分请求，开始解析 -->");

		// 使用 DiskFileItemFactory
		DiskFileItemFactory factory = new DiskFileItemFactory();
		ServletFileUpload upload = new ServletFileUpload(factory);
		List<FileItem> items = upload.parseRequest(request);

		// 调试：输出解析到的项目数量
		out.println("<!-- 解析到的项目总数: " + items.size() + " -->");

		try {
			com.tmri.tfc.webservice.FileItemArray fileItemArray = new com.tmri.tfc.webservice.FileItemArray();

			// 调试：查看 FileItem 类的结构
			com.tmri.tfc.webservice.FileItem testItem = new com.tmri.tfc.webservice.FileItem();
			Class<?> clazz = testItem.getClass();

			out.println("<!-- FileItem 类的方法：");
			for (Method method : clazz.getMethods()) {
				out.println(method.getName());
			}
			out.println("-->");

			out.println("<!-- FileItem 类的字段：");
			for (Field field : clazz.getFields()) {
				out.println(field.getName() + " : " + field.getType().getSimpleName());
			}
			out.println("-->");

			// 收集所有文件和对应的路径
			Map<String, String> filePaths = new HashMap<>();
			List<com.tmri.tfc.webservice.FileItem> wsFileItems = new ArrayList<>();

			// 首先收集所有路径参数
			out.println("<!-- ========== 路径参数列表 ========== -->");
			for (FileItem item : items) {
				if (item.isFormField() && item.getFieldName().startsWith("path_")) {
					String index = item.getFieldName().substring(5);
					String pathValue = item.getString("UTF-8");
					filePaths.put(index, pathValue);
					out.println("<!-- 路径参数 - index: " + index + ", path: " + pathValue + " -->");
				}
			}
			out.println("<!-- 收集到的路径参数数量: " + filePaths.size() + " -->");

			// 然后处理文件项
			out.println("<!-- ========== 文件项列表 ========== -->");
			int fileCount = 0;
			for (FileItem item : items) {
				if (!item.isFormField() && item.getFieldName().startsWith("file_")) {
					String index = item.getFieldName().substring(5);
					String filePath = filePaths.get(index);

					out.println("<!-- 文件项 - fieldName: " + item.getFieldName() + ", index: " + index + ", 文件名: "
							+ item.getName() + ", 文件大小: " + item.getSize() + " bytes -->");

					if (filePath != null && !filePath.trim().isEmpty() && item.getSize() > 0) {
						fileCount++;
						out.println("<!-- 有效文件 #" + fileCount + " - HDFS路径: " + filePath + ", 本地文件名: "
								+ item.getName() + ", 大小: " + item.getSize() + " bytes -->");

						// 创建 WebService FileItem 对象
						com.tmri.tfc.webservice.FileItem wsFileItem = new com.tmri.tfc.webservice.FileItem();

						// 根据调试信息设置正确的属性
						// 这里需要根据上面的调试输出确定正确的属性名

						wsFileItems.add(wsFileItem);
						fileItemArray.getFileItem().add(wsFileItem);

					} else {
						out.println("<!-- 无效文件 - 原因: "
								+ (filePath == null ? "路径为空" : filePath.trim().isEmpty() ? "路径为空字符串" : "文件大小为0")
								+ " -->");
					}
				}
			}

			out.println("<!-- ========== 汇总信息 ========== -->");
			out.println("<!-- 总文件项数量: " + fileCount + " -->");
			out.println("<!-- WebService FileItem 数量: " + wsFileItems.size() + " -->");
			out.println("<!-- fileItemArray 中的文件数量: "
					+ (fileItemArray.getFileItem() != null ? fileItemArray.getFileItem().size() : 0) + " -->");

			if (fileItemArray.getFileItem() != null && !fileItemArray.getFileItem().isEmpty()) {
				// 调用WebService
				out.println("<!-- 开始调用WebService uploadMultiFiles -->");
				result = t.getApplication().uploadMultiFiles(fileItemArray);
				out.println("<!-- WebService调用完成，结果: " + result + " -->");
			} else {
				result = "错误：没有有效的文件可上传";
				out.println("<!-- 错误：没有有效的文件可上传 -->");
			}

		} catch (Exception e) {
			e.printStackTrace();
			result = "多文件上传失败: " + e.getMessage();
			out.println("<!-- 异常信息: " + e.getMessage() + " -->");
			out.println("<!-- 异常堆栈: ");
			StringWriter sw = new StringWriter();
			PrintWriter pw = new PrintWriter(sw);
			e.printStackTrace(pw);
			out.println(sw.toString().replace("--", "__")); // 避免在注释中提前结束
			out.println(" -->");
		}
	}

	out.println("<!-- ========== 最终结果 ========== -->");
	out.println("<!-- result: " + result + " -->");
	out.println("<!-- ========== 调试信息结束 ========== -->");
%>

<script type="text/javascript">
	function showResult(result) {
		// 在控制台输出调试信息
		console.log("上传结果:", result);

		// 如果是错误信息，用红色显示
		if (result.includes("错误") || result.includes("失败")) {
			alert("❌ " + result);
		} else {
			alert("✅ " + result);
		}

		// 延迟跳转，让用户有时间看到结果
		setTimeout(function() {
			window.location.href = "index.jsp";
		}, 1000);
	}
</script>

<body
	onload="showResult('<%=result.replace("'", "\\'").replace("\n", "\\n")%>')">
	<!-- 页面加载时显示调试信息 -->
	<div style="display: none;">
		<pre id="debugInfo">
			调试信息已输出到控制台和HTML注释中
			请在浏览器开发者工具中查看网络请求和响应
		</pre>
	</div>
</body>