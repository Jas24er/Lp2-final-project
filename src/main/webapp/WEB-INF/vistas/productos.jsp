<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="theme-color" content="#0f172a">
    <link rel="icon" type="image/png" href="${pageContext.request.contextPath}/assets/stoncks-icon.png">
    <link rel="apple-touch-icon" href="${pageContext.request.contextPath}/assets/stoncks-icon.png">
    <title>stoNcks — Productos</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <%@ include file="_assets-version.jspf" %>
    <%@ include file="_anti-fouc.jspf" %>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/assets/stoncks.css?v=${stoncksCssVer}">
</head>
<body>
<div id="stoncks-ssr" hidden
     data-page="productos"
     data-ctx="${pageContext.request.contextPath}"
     data-user-nombre="<c:out value='${sessionScope.usuario.nombreCompleto}'/>"
     data-user-rol="<c:out value='${sessionScope.usuario.nombreRol}'/>"
     data-user-empresa="<c:out value='${sessionScope.usuario.nombreEmpresa}'/>"
     data-user-alias="<c:out value='${sessionScope.usuario.alias}'/>"
     data-flash-success="<c:out value='${sessionScope.flashSuccess}'/>"
     data-flash-error="<c:out value='${sessionScope.flashError}'/>"
     data-vista="<c:out value='${vista}'/>"
     data-buscar="<c:out value='${buscar}'/>"
     data-open-modal="<c:out value='${param.modal}'/>">
    <c:forEach var="p" items="${productos}">
        <span data-item="producto"
              data-id="${p.id}"
              data-sku="<c:out value='${p.codigoSKU}'/>"
              data-nombre="<c:out value='${p.nombre}'/>"
              data-descripcion="<c:out value='${p.descripcion}'/>"
              data-id-categoria="${p.idCategoria}"
              data-nombre-categoria="<c:out value='${p.nombreCategoria}'/>"
              data-precio="${p.precio}"
              data-stock-disp="${p.stockDisponible}"
              data-stock-min="${p.stockMinimo}"
              data-imagen="<c:out value='${p.rutaImagen}'/>"></span>
    </c:forEach>
    <c:forEach var="cat" items="${categorias}">
        <span data-item="categoria"
              data-id="${cat.id}"
              data-nombre="<c:out value='${cat.nombre}'/>"
              data-descripcion="<c:out value='${cat.descripcion}'/>"
              data-id-unidad="${cat.idUnidadMedida}"
              data-nombre-unidad="<c:out value='${cat.nombreUnidad}'/>"
              data-simbolo-unidad="<c:out value='${cat.simboloUnidad}'/>"></span>
    </c:forEach>
    <c:forEach var="u" items="${unidades}">
        <span data-item="unidad"
              data-id="${u.id}"
              data-nombre="<c:out value='${u.nombre}'/>"
              data-simbolo="<c:out value='${u.simbolo}'/>"
              data-base="<c:out value='${u.unidadBase}'/>"
              data-equivalente="${u.valorEquivalente}"></span>
    </c:forEach>
</div>
<c:remove var="flashSuccess" scope="session"/>
<c:remove var="flashError" scope="session"/>
<div id="root"></div>
<script type="module" src="${pageContext.request.contextPath}/assets/stoncks.js?v=${stoncksJsVer}"></script>
</body>
</html>
