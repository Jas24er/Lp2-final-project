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
    <title>stoNcks — Movimientos</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <%@ include file="_assets-version.jspf" %>
    <%@ include file="_anti-fouc.jspf" %>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/assets/stoncks.css?v=${stoncksCssVer}">
</head>
<body>
<div id="stoncks-ssr" hidden
     data-page="movimientos"
     data-ctx="${pageContext.request.contextPath}"
     data-user-nombre="<c:out value='${sessionScope.usuario.nombreCompleto}'/>"
     data-user-rol="<c:out value='${sessionScope.usuario.nombreRol}'/>"
     data-user-empresa="<c:out value='${sessionScope.usuario.nombreEmpresa}'/>"
     data-user-alias="<c:out value='${sessionScope.usuario.alias}'/>"
     data-flash-success="<c:out value='${sessionScope.flashSuccess}'/>"
     data-flash-error="<c:out value='${sessionScope.flashError}'/>"
     data-vista="<c:out value='${vista}'/>"
     data-buscar="<c:out value='${buscar}'/>"
     data-fecha="<c:out value='${fecha}'/>"
     data-bodega="<c:out value='${bodega}'/>"
     data-tipo="<c:out value='${tipo}'/>"
     data-cnt-entradas="${cntEntradas != null ? cntEntradas : 0}"
     data-cnt-salidas="${cntSalidas != null ? cntSalidas : 0}"
     data-cnt-transf="${cntTransf != null ? cntTransf : 0}"
     data-cnt-ajustes="${cntAjustes != null ? cntAjustes : 0}">
    <c:forEach var="m" items="${movimientos}">
        <span data-item="movimiento"
              data-id="${m.id}"
              data-fecha="<c:out value='${m.fechaHora}'/>"
              data-referencia="<c:out value='${m.referencia}'/>"
              data-tipo="<c:out value='${m.tipoMovimiento}'/>"
              data-producto="<c:out value='${m.nombreProducto}'/>"
              data-sku="<c:out value='${m.codigoSKU}'/>"
              data-origen="<c:out value='${m.bodegaOrigen}'/>"
              data-destino="<c:out value='${m.bodegaDestino}'/>"
              data-saldo-ant="${m.saldoAnterior}"
              data-cantidad="${m.cantidad}"
              data-saldo-res="${m.saldoResultante}"
              data-autor="<c:out value='${m.nombreUsuarioAutor}'/>"
              data-motivo="<c:out value='${m.motivo}'/>"
              data-lote="<c:out value='${m.loteVencimiento}'/>"
              data-evidencia="<c:out value='${m.rutaEvidencia}'/>"
              data-estado="<c:out value='${m.estado}'/>"></span>
    </c:forEach>
    <c:forEach var="p" items="${productos}">
        <span data-item="producto"
              data-id="${p.id}"
              data-sku="<c:out value='${p.codigoSKU}'/>"
              data-nombre="<c:out value='${p.nombre}'/>"
              data-stock-disp="${p.stockDisponible}"></span>
    </c:forEach>
</div>
<c:remove var="flashSuccess" scope="session"/>
<c:remove var="flashError" scope="session"/>
<div id="root"></div>
<script type="module" src="${pageContext.request.contextPath}/assets/stoncks.js?v=${stoncksJsVer}"></script>
</body>
</html>
