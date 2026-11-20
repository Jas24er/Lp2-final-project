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
    <title>stoNcks — Inicio</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <%@ include file="_assets-version.jspf" %>
    <%@ include file="_anti-fouc.jspf" %>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/assets/stoncks.css?v=${stoncksCssVer}">
</head>
<body>
<div id="stoncks-ssr" hidden
     data-page="home"
     data-ctx="${pageContext.request.contextPath}"
     data-user-nombre="<c:out value='${sessionScope.usuario.nombreCompleto}'/>"
     data-user-rol="<c:out value='${sessionScope.usuario.nombreRol}'/>"
     data-user-empresa="<c:out value='${sessionScope.usuario.nombreEmpresa}'/>"
     data-user-alias="<c:out value='${sessionScope.usuario.alias}'/>"
     data-error="<c:out value='${error}'/>"
     data-flash-success="<c:out value='${sessionScope.flashSuccess}'/>"
     data-flash-error="<c:out value='${sessionScope.flashError}'/>"
     data-periodo="<c:out value='${periodo}'/>"
     data-cat-filtro="<c:out value='${idCategoriaFiltro}'/>"
     data-stock-total="${resumenStock.stockTotal != null ? resumenStock.stockTotal : 0}"
     data-stock-bajo="${resumenStock.stockBajo != null ? resumenStock.stockBajo : 0}"
     data-stock-agotados="${resumenStock.agotados != null ? resumenStock.agotados : 0}">
    <c:forEach var="cat" items="${categorias}">
        <span data-item="categoria"
              data-id="${cat.id}"
              data-nombre="<c:out value='${cat.nombre}'/>"></span>
    </c:forEach>
    <c:forEach var="emp" items="${empleados}">
        <span data-item="empleado"
              data-nombre="<c:out value='${emp.nombre}'/>"
              data-rol="<c:out value='${emp.rol}'/>"
              data-actividad="<c:out value='${emp.actividad}'/>"></span>
    </c:forEach>
</div>
<c:remove var="flashSuccess" scope="session"/>
<c:remove var="flashError" scope="session"/>
<script id="stoncks-pastel-json" type="application/json">${not empty pastelJson ? pastelJson : '[]'}</script>
<script id="stoncks-tendencia-json" type="application/json">${not empty tendenciaJson ? tendenciaJson : '[]'}</script>
<div id="root"></div>
<script type="module" src="${pageContext.request.contextPath}/assets/stoncks.js?v=${stoncksJsVer}"></script>
</body>
</html>
