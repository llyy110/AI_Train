<%@ page language="java"
         import="java.util.*,
                 java.io.*,
                 org.apache.commons.fileupload.*,
                 org.apache.commons.fileupload.servlet.*,
                 org.apache.commons.fileupload.disk.*,
                 com.tmri.tfc.webservice.*,
                 java.net.URLEncoder,
                 org.apache.commons.fileupload.FileItem"
         pageEncoding="utf-8" %>
<%
    response.setHeader("X-Content-Type-Options", "nosniff");
%>

<%
    request.setCharacterEncoding("utf-8");
    String result = "";
    WebService t = new WebService();

    // 检查请求是否为多部分请求
    if (!ServletFileUpload.isMultipartContent(request)) {
        result = "错误：请求不是多部分请求";
    } else {
        // 使用 DiskFileItemFactory
        DiskFileItemFactory factory = new DiskFileItemFactory();
        ServletFileUpload upload = new ServletFileUpload(factory);
        List<FileItem> items = upload.parseRequest(request);
        FileItem fileItem = null;

        try {
            for (FileItem item : items) {
                if (!item.isFormField()) {
                    fileItem = item;
                    break;
                }
            }

            if (fileItem != null && !fileItem.getName().isEmpty()) {
                String filename = fileItem.getName();
                int index = filename.lastIndexOf("\\");
                if (index != -1) {
                    filename = filename.substring(index + 1);
                }
                byte[] buffer = fileItem.get();
                result = t.getApplication().upload(filename, buffer);
            } else {
                result = "错误：没有选择文件";
            }
        } catch (Exception e) {
            e.printStackTrace();
            result = "文件上传失败: " + e.getMessage();
        }
    }
%>
<script type="text/javascript">
    // 显示结果后跳转回 index.jsp
    function showResult(result) {
        alert(result);
        window.location.href = "index.jsp";
    }
</script>
<body onload="showResult('<%=result%>')">
</body>
