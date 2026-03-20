<%@ page language="java" import="java.util.*" pageEncoding="utf-8"%>
<%@ page import="com.tmri.tfc.webservice.*"%>
<%@ page import="com.tmri.tfc.webservice.TestWebService"%>

<%
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    response.setHeader("Pragma", "no-cache");
    response.setDateHeader("Expires", 0);
%>

<%
    System.out.println("===============FileSelectingPage=============");

    // 处理 AJAX 请求
    String currentPathParam = request.getParameter("current_path");
    System.out.println("current_path: " + currentPathParam);

    if (currentPathParam != null) {
        List<String> itemList = new ArrayList<>();
        try {
            TestWebService t = new TestWebService();
            StringArray itemArray = t.getApplication().fileSelecting(currentPathParam);
            
            itemList = itemArray.getString();
            
            System.out.println("===== 调试信息：获取到的项目列表 =====");
            System.out.println("当前路径：" + currentPathParam);
            System.out.println("项目数量：" + (itemList != null ? itemList.size() : 0));
            if (itemList != null) {
                for (String item : itemList) {
                    System.out.println("原始数据：" + item);
                }
            }
            System.out.println("=====================================");
            
        } catch (Exception e) {
            e.printStackTrace();
        }

        if (itemList != null && !itemList.isEmpty()) {
            for (String item : itemList) {
                // 解析后端返回的格式："类型:路径"
                String[] parts = item.split(":", 2);
                if (parts.length != 2) continue;
                
                String type = parts[0];
                String fullPath = parts[1];
                
                // 提取显示名称（路径的最后一部分）
                String displayName = fullPath.substring(fullPath.lastIndexOf('/') + 1);
                
                if ("DIR".equals(type)) {
                    // 目录：可点击进入，也可被选中
                    out.println("<div class='directory-option selectable-item' data-path='" + fullPath + "' data-type='directory'>");
                    out.println("📁 " + displayName);
                    out.println("</div>");
                } else if ("FILE".equals(type)) {
                    // 文件：不可进入，但可被选中
                    out.println("<div class='file-option selectable-item' data-path='" + fullPath + "' data-type='file'>");
                    out.println("📄 " + displayName);
                    out.println("</div>");
                }
            }
        } else {
            out.println("<div style='padding: 10px; color: #666;'>该目录下没有内容</div>");
        }

        return;
    }
%>