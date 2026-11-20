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
    <title>stoNcks — Recuperar Contraseña</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <%@ include file="_assets-version.jspf" %>
    <%@ include file="_anti-fouc.jspf" %>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/assets/stoncks.css?v=${stoncksCssVer}">
</head>
<body>
<div id="stoncks-ssr" hidden
     data-page="recuperarClave"
     data-ctx="${pageContext.request.contextPath}"
     data-error="<c:out value='${error}'/>"
     data-exito="<c:out value='${exito}'/>"
     data-codigo-demo="<c:out value='${sessionScope.codigoDemoRecuperacion}'/>"
     data-paso-recuperacion="<c:out value='${pasoRecuperacion}'/>"
     data-identificador-recuperacion="<c:out value='${identificadorRecuperacion}'/>"
     data-correo-enmascarado="<c:out value='${correoEnmascarado}'/>"
     data-ultimo-envio="${sessionScope.recuperarUltimoEnvioMs != null ? sessionScope.recuperarUltimoEnvioMs : 0}">
</div>
<div id="root"></div>
<script type="module" src="${pageContext.request.contextPath}/assets/stoncks.js?v=${stoncksJsVer}"></script>
</body>
</html>
