package com.stoncks.stoncksweb.config;

import jakarta.activation.DataHandler;
import jakarta.mail.Authenticator;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.Part;
import jakarta.mail.PasswordAuthentication;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeBodyPart;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import jakarta.mail.util.ByteArrayDataSource;
import jakarta.servlet.ServletContext;

import java.io.IOException;
import java.io.InputStream;
import java.io.UnsupportedEncodingException;
import java.util.Locale;
import java.util.Map;
import java.util.Properties;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Servicio centralizado para el envío de correos transaccionales vía SMTP
 * con diseño Liquid Glass minimalista en blanco y negro alineado a stoNcks,
 * compatible con modo claro y modo oscuro en Gmail (iOS/Android), Apple Mail y Outlook.
 *
 * Configurado por defecto para Gmail (smtp.gmail.com:587) con la cuenta
 * edgarjaser1790@gmail.com y remitente no-reply@stoncks.site.
 */
public final class ServicioCorreo {

    private static final String DEFAULT_HOST = "smtp.gmail.com";
    private static final String DEFAULT_PORT = "587";
    private static final String DEFAULT_USER = "edgarjaser1790@gmail.com";
    private static final String DEFAULT_FROM = "no-reply@stoncks.site";
    private static final String DEFAULT_FROM_NAME = "stoNcks";
    private static final String DEFAULT_LOGIN_URL = "https://stoncks.site/login";

    private static final String LOGO_RESOURCE_PATH = "/email/stoncks-icon.png";
    private static final String LOGO_CONTENT_ID = "stoncks-logo";
    private static final byte[] LOGO_PNG_BYTES = cargarRecursoClasspath(LOGO_RESOURCE_PATH);

    private static final Pattern TOKEN_PATTERN = Pattern.compile("\\{\\{([A-Z0-9_]+)}}");

    private ServicioCorreo() {
    }

    /**
     * Indica si la contraseña SMTP está configurada en las variables de entorno.
     */
    public static boolean estaConfigurado() {
        return !esVacio(System.getenv("SMTP_PASSWORD"));
    }

    /**
     * Envía el código de verificación de 6 dígitos al usuario recién registrado.
     */
    public static void enviarCodigoVerificacion(String destinatario, String nombre, String codigo)
            throws MessagingException {
        String nombrePlano = esVacio(nombre) ? "usuario" : nombre.trim();
        String codigoPlano = codigo == null ? "" : codigo.trim();
        String html = construirHtmlVerificacion(nombre, codigo);
        String textoPlano = """
                stoNcks — Verificación de cuenta

                Hola %s,
                Usa el siguiente código de 6 dígitos para verificar tu cuenta y comenzar en stoNcks:

                %s

                Si no solicitaste este registro, puedes ignorar este mensaje de forma segura.

                Enviado automáticamente por stoNcks · No respondas a este correo.
                """.formatted(nombrePlano, codigoPlano);

        enviarCorreo(destinatario, "stoNcks — Código de verificación", textoPlano, html);
    }

    /**
     * Envía el código de recuperación de 6 dígitos para restablecer la contraseña.
     */
    public static void enviarCodigoRecuperacion(String destinatario, String nombre, String codigo)
            throws MessagingException {
        String nombrePlano = esVacio(nombre) ? "usuario" : nombre.trim();
        String codigoPlano = codigo == null ? "" : codigo.trim();
        String html = construirHtmlRecuperacion(nombre, codigo);
        String textoPlano = """
                stoNcks — Recuperación de acceso

                Hola %s,
                Recibimos una solicitud para restablecer la contraseña de tu cuenta en stoNcks.
                Usa el siguiente código de 6 dígitos:

                %s

                Este código es válido durante 15 minutos (máximo 5 intentos).
                Si no solicitaste cambiar tu contraseña, puedes ignorar este mensaje; tu contraseña actual seguirá activa.

                Enviado automáticamente por stoNcks · No respondas a este correo.
                """.formatted(nombrePlano, codigoPlano);

        enviarCorreo(destinatario, "stoNcks — Código para restablecer contraseña", textoPlano, html);
    }

    /**
     * Notifica de forma asíncrona que la contraseña de la cuenta fue restablecida con éxito.
     */
    public static void enviarConfirmacionCambioClaveAsync(ServletContext ctx,
                                                          String destinatario, String nombre,
                                                          String urlLogin) {
        ejecutarAsync(ctx, "Error al enviar confirmación de cambio de contraseña", () -> {
            String nombrePlano = esVacio(nombre) ? "usuario" : nombre.trim();
            String urlNormalizada = normalizarUrlSegura(urlLogin);
            String html = construirHtmlConfirmacionCambioClave(nombre, urlLogin);
            String textoPlano = """
                    stoNcks — Seguridad de cuenta

                    Hola %s,
                    La contraseña de tu cuenta en stoNcks fue restablecida correctamente. Ya puedes iniciar sesión con tu nueva clave.

                    Iniciar sesión: %s

                    Si no reconoces este cambio, comunícate de inmediato con el administrador de tu empresa.

                    Enviado automáticamente por stoNcks · No respondas a este correo.
                    """.formatted(nombrePlano, urlNormalizada);

            enviarCorreo(destinatario, "stoNcks — Tu contraseña ha sido restablecida", textoPlano, html);
        });
    }

    /**
     * Envía de forma asíncrona el correo de bienvenida al personal agregado.
     */
    public static void enviarBienvenidaPersonalAsync(ServletContext ctx,
                                                     String destinatario, String nombre,
                                                     String nombreEmpresa, String nombreRol,
                                                     String alias, String claveTemporal,
                                                     String urlLogin) {
        ejecutarAsync(ctx, "Error al enviar correo de bienvenida", () ->
                enviarBienvenidaPersonal(destinatario, nombre, nombreEmpresa, nombreRol, alias, claveTemporal, urlLogin)
        );
    }

    /**
     * Envía un correo de bienvenida cuando un administrador agrega a un empleado o administrador.
     */
    public static void enviarBienvenidaPersonal(String destinatario, String nombre,
                                                String nombreEmpresa, String nombreRol,
                                                String alias, String claveTemporal,
                                                String urlLogin)
            throws MessagingException {
        String nombrePlano = esVacio(nombre) ? "usuario" : nombre.trim();
        String empresaPlana = esVacio(nombreEmpresa) ? "tu empresa" : nombreEmpresa.trim();
        String rolPlano = esVacio(nombreRol) ? "empleado" : nombreRol.trim().toLowerCase(Locale.ROOT);
        String aliasPlano = esVacio(alias) ? (destinatario == null ? "" : destinatario.trim()) : alias.trim();
        String clavePlana = claveTemporal == null ? "" : claveTemporal;
        String urlNormalizada = normalizarUrlSegura(urlLogin);

        String html = construirHtmlBienvenidaPersonal(
                nombre, nombreEmpresa, nombreRol, aliasPlano, claveTemporal, urlLogin
        );
        String textoPlano = """
                stoNcks — Invitación de equipo

                Hola %s,
                Has sido agregado como %s de %s en stoNcks.

                Tus credenciales de acceso:
                Usuario: %s
                Clave temporal: %s

                Por seguridad, el sistema te pedirá cambiar esta contraseña al iniciar sesión por primera vez.

                Acceder a stoNcks: %s

                Enviado automáticamente por stoNcks · No respondas a este correo.
                """.formatted(nombrePlano, rolPlano, empresaPlana, aliasPlano, clavePlana, urlNormalizada);

        enviarCorreo(
                destinatario,
                "stoNcks — Te agregaron a " + (esVacio(nombreEmpresa) ? "una empresa" : nombreEmpresa.trim()),
                textoPlano,
                html
        );
    }

    /**
     * Notifica de forma asíncrona cambios relevantes en la cuenta del empleado (cambio de rol o desactivación).
     */
    public static void enviarNotificacionCuentaAsync(ServletContext ctx,
                                                     String destinatario, String nombre,
                                                     String nombreEmpresa, String tituloBadge,
                                                     String asunto, String mensajeDetalle,
                                                     String urlLogin) {
        ejecutarAsync(ctx, "Error al enviar notificación de cuenta", () -> {
            String nombrePlano = esVacio(nombre) ? "usuario" : nombre.trim();
            String empresaPlana = esVacio(nombreEmpresa) ? "tu empresa" : nombreEmpresa.trim();
            String detallePlano = mensajeDetalle == null ? "" : mensajeDetalle.trim();
            String enlaceTexto = esVacio(urlLogin) ? "" : "\nIniciar sesión: " + normalizarUrlSegura(urlLogin) + "\n";

            String html = construirHtmlNotificacionCuenta(
                    nombre, nombreEmpresa, tituloBadge, asunto, mensajeDetalle, urlLogin
            );
            String textoPlano = """
                    stoNcks — %s

                    Hola %s,
                    %s

                    Si tienes dudas sobre este cambio en %s, comunícate con tu administrador.%s
                    Enviado automáticamente por stoNcks · No respondas a este correo.
                    """.formatted(
                    esVacio(tituloBadge) ? "Aviso de cuenta" : tituloBadge.trim(),
                    nombrePlano,
                    detallePlano,
                    empresaPlana,
                    enlaceTexto
            );

            enviarCorreo(
                    destinatario,
                    "stoNcks — " + (esVacio(asunto) ? "Notificación de cuenta" : asunto.trim()),
                    textoPlano,
                    html
            );
        });
    }

    static String construirHtmlVerificacion(String nombre, String codigo) {
        String nombreSeguro = escaparHtml(esVacio(nombre) ? "usuario" : nombre.trim());
        String codigoSeguro = escaparHtml(codigo == null ? "" : codigo.trim());

        String titulo = construirCabeceraHero("Confirma tu correo electr&#243;nico", "");
        String saludo = construirSaludoYTexto(
                nombreSeguro,
                "Usa el siguiente c&#243;digo de 6 d&#237;gitos para verificar tu cuenta y comenzar en <strong class=\"st-ink\" style=\"color: #09090b;\">stoNcks</strong>:"
        );
        String cajaOtp = construirCajaOtp(
                "C&#243;digo de verificaci&#243;n",
                codigoSeguro,
                "C&#243;digo de 6 d&#237;gitos &middot; Uso &#250;nico"
        );
        String nota = construirNotaDiscreta(
                "Si no solicitaste este registro, puedes ignorar este mensaje de forma segura."
        );

        return construirPlantillaMonocromo(
                "stoNcks — Código de verificación",
                "Tu código de verificación de stoNcks es " + codigoSeguro + ".",
                "Verificaci&#243;n",
                titulo + saludo + cajaOtp + nota
        );
    }

    static String construirHtmlRecuperacion(String nombre, String codigo) {
        String nombreSeguro = escaparHtml(esVacio(nombre) ? "usuario" : nombre.trim());
        String codigoSeguro = escaparHtml(codigo == null ? "" : codigo.trim());

        String titulo = construirCabeceraHero("Restablece tu contrase&#241;a", "");
        String saludo = construirSaludoYTexto(
                nombreSeguro,
                "Recibimos una solicitud para restablecer la contrase&#241;a de tu cuenta en <strong class=\"st-ink\" style=\"color: #09090b;\">stoNcks</strong>. Usa el siguiente c&#243;digo de 6 d&#237;gitos:"
        );
        String cajaOtp = construirCajaOtp(
                "C&#243;digo de recuperaci&#243;n",
                codigoSeguro,
                "V&#225;lido por 15 minutos &middot; M&#225;ximo 5 intentos"
        );
        String nota = construirNotaDiscreta(
                "Si no solicitaste cambiar tu contrase&#241;a, puedes ignorar este mensaje de forma segura; tu contrase&#241;a actual seguir&#225; activa."
        );

        return construirPlantillaMonocromo(
                "stoNcks — Código de recuperación",
                "Tu código de recuperación de stoNcks es " + codigoSeguro + " (válido por 15 minutos).",
                "Recuperaci&#243;n",
                titulo + saludo + cajaOtp + nota
        );
    }

    static String construirHtmlConfirmacionCambioClave(String nombre, String urlLogin) {
        String nombreSeguro = escaparHtml(esVacio(nombre) ? "usuario" : nombre.trim());
        String urlSegura = escaparHtml(normalizarUrlSegura(urlLogin));

        String titulo = construirCabeceraHero("Contrase&#241;a actualizada", "");
        String saludo = construirSaludo(nombreSeguro);
        String estado = construirCajaEstado(
                true,
                "&#10003;",
                "La contrase&#241;a de tu cuenta en <strong class=\"st-ink\" style=\"color: #09090b;\">stoNcks</strong> fue restablecida correctamente. Ya puedes iniciar sesi&#243;n con tu nueva clave."
        );
        String nota = construirNotaDiscreta(
                "Si no reconoces este cambio, comun&#237;cate de inmediato con el administrador de tu empresa."
        );
        String boton = construirBotonPrimario(urlSegura, "Iniciar sesi&#243;n en stoNcks &rarr;");

        return construirPlantillaMonocromo(
                "stoNcks — Contraseña actualizada",
                "La contraseña de tu cuenta en stoNcks fue restablecida correctamente.",
                "Seguridad",
                titulo + saludo + estado + nota + boton
        );
    }

    static String construirHtmlBienvenidaPersonal(String nombre, String nombreEmpresa, String nombreRol,
                                                String alias, String claveTemporal, String urlLogin) {
        String nombreSeguro = escaparHtml(esVacio(nombre) ? "usuario" : nombre.trim());
        String empresaSegura = escaparHtml(esVacio(nombreEmpresa) ? "tu empresa" : nombreEmpresa.trim());
        String rolSeguro = escaparHtml(esVacio(nombreRol) ? "empleado" : nombreRol.trim().toLowerCase(Locale.ROOT));
        String aliasSeguro = escaparHtml(esVacio(alias) ? "usuario" : alias.trim());
        String claveSegura = escaparHtml(claveTemporal == null ? "" : claveTemporal);
        String urlSegura = escaparHtml(normalizarUrlSegura(urlLogin));

        String titulo = construirCabeceraHero("Bienvenido a " + empresaSegura, "");
        String saludo = construirSaludoYTexto(
                nombreSeguro,
                aplicarTokens(
                        "Has sido agregado como <strong class=\"st-ink\" style=\"color: #09090b;\">{{ROL}}</strong> de <strong class=\"st-ink\" style=\"color: #09090b;\">{{EMPRESA}}</strong> en <strong class=\"st-ink\" style=\"color: #09090b;\">stoNcks</strong>.",
                        Map.of("ROL", rolSeguro, "EMPRESA", empresaSegura)
                )
        );

        String cajaCredenciales = aplicarTokens("""
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="st-surface" bgcolor="#f4f4f5" style="margin: 20px 0 18px; border-collapse: separate; background-color: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 16px; box-shadow: inset 0 1px 0 #ffffff;">
                  <tr>
                    <td style="padding: 18px 20px;">
                      <div class="st-muted" style="margin: 0 0 14px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1.4px; color: #71717a;">
                        Credenciales de acceso
                      </div>
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                        <tr>
                          <td class="st-divider" style="padding: 0 0 12px; border-bottom: 1px solid #e4e4e7;">
                            <div class="st-muted" style="margin: 0 0 3px; font-size: 12px; color: #71717a;">Usuario</div>
                            <div class="st-ink" style="font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 15px; font-weight: 700; color: #09090b; word-break: break-all;">{{ALIAS}}</div>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 12px 0 0;">
                            <div class="st-muted" style="margin: 0 0 4px; font-size: 12px; color: #71717a;">Clave temporal</div>
                            <div class="st-chip" style="display: inline-block; background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 8px; padding: 6px 11px; font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 15px; font-weight: 700; color: #09090b; word-break: break-all;">{{CLAVE}}</div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
                """, Map.of("ALIAS", aliasSeguro, "CLAVE", claveSegura));

        String avisoSeguridad = """
                <div class="st-note-bar" style="margin: 0 0 6px; border-left: 2px solid #09090b; padding: 2px 0 2px 12px;">
                  <p class="st-muted" style="margin: 0; font-size: 13px; line-height: 1.55; color: #71717a;">
                    Por seguridad, el sistema te pedir&#225; cambiar esta contrase&#241;a al iniciar sesi&#243;n por primera vez.
                  </p>
                </div>
                """;

        String boton = construirBotonPrimario(urlSegura, "Acceder a stoNcks &rarr;");

        return construirPlantillaMonocromo(
                "stoNcks — Bienvenido a " + empresaSegura,
                "Tus credenciales de acceso para " + empresaSegura + " en stoNcks ya están listas.",
                "Invitaci&#243;n",
                titulo + saludo + cajaCredenciales + avisoSeguridad + boton
        );
    }

    static String construirHtmlNotificacionCuenta(String nombre, String nombreEmpresa, String tituloBadge,
                                                  String asunto, String mensajeDetalle, String urlLogin) {
        String nombreSeguro = escaparHtml(esVacio(nombre) ? "usuario" : nombre.trim());
        String empresaSegura = escaparHtml(esVacio(nombreEmpresa) ? "tu empresa" : nombreEmpresa.trim());
        String badgeSeguro = escaparHtml(esVacio(tituloBadge) ? "Notificaci&#243;n" : tituloBadge.trim());
        String asuntoLimpio = esVacio(asunto) ? "" : asunto.trim();
        String tituloHero = asuntoLimpio.isEmpty() ? empresaSegura : escaparHtml(asuntoLimpio);
        String subtitulo = asuntoLimpio.isEmpty() ? "" : empresaSegura;
        String detalleSeguro = escaparHtml(mensajeDetalle == null ? "" : mensajeDetalle.trim());

        String icono = esNotificacionCritica(tituloBadge, asunto) ? "!" : "i";
        String titulo = construirCabeceraHero(tituloHero, subtitulo);
        String saludo = construirSaludo(nombreSeguro);
        String estado = construirCajaEstado(false, icono, detalleSeguro);
        String nota = construirNotaDiscreta(
                "Si tienes dudas sobre este cambio en <strong class=\"st-ink\" style=\"color: #09090b;\">" + empresaSegura + "</strong>, comun&#237;cate con tu administrador."
        );
        String boton = esVacio(urlLogin)
                ? ""
                : construirBotonPrimario(escaparHtml(normalizarUrlSegura(urlLogin)), "Ir a stoNcks &rarr;");

        return construirPlantillaMonocromo(
                "stoNcks — " + tituloHero,
                detalleSeguro,
                badgeSeguro,
                titulo + saludo + estado + nota + boton
        );
    }

    private static boolean esNotificacionCritica(String tituloBadge, String asunto) {
        String combinado = ((tituloBadge == null ? "" : tituloBadge) + " " + (asunto == null ? "" : asunto))
                .toLowerCase(Locale.ROOT);
        return combinado.contains("desactiv") || combinado.contains("elimin") || combinado.contains("suspend");
    }

    private static String construirCabeceraHero(String tituloHero, String subtitulo) {
        String subHtml = esVacio(subtitulo)
                ? ""
                : "<p class=\"st-muted\" style=\"margin: 4px 0 0; font-size: 13px; line-height: 1.5; color: #71717a;\">" + subtitulo + "</p>";
        return aplicarTokens("""
                <div style="margin: 0 0 20px;">
                  <h1 class="st-ink st-hero-title" style="margin: 0; font-size: 22px; font-weight: 700; line-height: 1.25; letter-spacing: -0.025em; color: #09090b;">{{TITULO}}</h1>
                  {{SUBTITULO}}
                </div>
                """, Map.of("TITULO", tituloHero, "SUBTITULO", subHtml));
    }

    private static String construirSaludo(String nombreSeguro) {
        return aplicarTokens("""
                <p class="st-body" style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #3f3f46;">
                  Hola <strong class="st-ink" style="color: #09090b;">{{NOMBRE}}</strong>,
                </p>
                """, Map.of("NOMBRE", nombreSeguro));
    }

    private static String construirSaludoYTexto(String nombreSeguro, String parrafoHtml) {
        return aplicarTokens("""
                <p class="st-body" style="margin: 0 0 10px; font-size: 15px; line-height: 1.65; color: #3f3f46;">
                  Hola <strong class="st-ink" style="color: #09090b;">{{NOMBRE}}</strong>,
                </p>
                <p class="st-body" style="margin: 0 0 22px; font-size: 15px; line-height: 1.65; color: #3f3f46;">
                  {{PARRAFO}}
                </p>
                """, Map.of("NOMBRE", nombreSeguro, "PARRAFO", parrafoHtml));
    }

    private static String construirNotaDiscreta(String textoHtml) {
        return aplicarTokens("""
                <p class="st-muted" style="margin: 18px 0 0; font-size: 13px; line-height: 1.6; color: #71717a;">
                  {{TEXTO}}
                </p>
                """, Map.of("TEXTO", textoHtml));
    }

    private static String construirCajaOtp(String etiqueta, String codigoSeguro, String detalleMeta) {
        return aplicarTokens("""
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="st-surface" bgcolor="#f4f4f5" style="margin: 22px 0; border-collapse: separate; background-color: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 16px; box-shadow: inset 0 1px 0 #ffffff;">
                  <tr>
                    <td align="center" style="padding: 24px 18px 22px;">
                      <div class="st-muted" style="margin: 0 0 10px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1.8px; color: #71717a;">
                        {{ETIQUETA}}
                      </div>
                      <div class="st-ink st-otp-code" style="margin: 0; font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 36px; font-weight: 700; line-height: 1.15; letter-spacing: 10px; padding-left: 10px; color: #09090b;">{{CODIGO}}</div>
                      <div class="st-muted" style="margin: 12px 0 0; font-size: 12px; color: #71717a;">
                        {{DETALLE_META}}
                      </div>
                    </td>
                  </tr>
                </table>
                """, Map.of(
                "ETIQUETA", etiqueta,
                "CODIGO", codigoSeguro,
                "DETALLE_META", detalleMeta
        ));
    }

    private static String construirCajaEstado(boolean solido, String icono, String textoHtml) {
        String claseCirculo = solido ? "st-icon-circle-solid" : "st-icon-circle";
        String estiloCirculo = solido
                ? "width: 28px; height: 28px; border-radius: 999px; background-color: #09090b; border: 1px solid #09090b; text-align: center; line-height: 26px; font-size: 14px; font-weight: 700; color: #ffffff;"
                : "width: 28px; height: 28px; border-radius: 999px; background-color: #ffffff; border: 1px solid #d4d4d8; text-align: center; line-height: 26px; font-size: 14px; font-weight: 700; color: #09090b;";

        return aplicarTokens("""
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="st-surface" bgcolor="#f4f4f5" style="margin: 18px 0; border-collapse: separate; background-color: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 14px; box-shadow: inset 0 1px 0 #ffffff;">
                  <tr>
                    <td style="padding: 16px 18px;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                        <tr>
                          <td width="28" valign="top" style="padding-top: 2px;">
                            <div class="{{CLASE_CIRCULO}}" style="{{ESTILO_CIRCULO}}">{{ICONO}}</div>
                          </td>
                          <td width="14" style="font-size: 1px; line-height: 1px;">&nbsp;</td>
                          <td valign="middle">
                            <p class="st-body" style="margin: 0; font-size: 14px; line-height: 1.65; color: #3f3f46;">{{TEXTO}}</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
                """, Map.of(
                "CLASE_CIRCULO", claseCirculo,
                "ESTILO_CIRCULO", estiloCirculo,
                "ICONO", icono,
                "TEXTO", textoHtml
        ));
    }

    private static String construirBotonPrimario(String urlSegura, String etiqueta) {
        return aplicarTokens("""
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 26px 0 4px;">
                  <tr>
                    <td align="center">
                      <a href="{{URL}}" target="_blank" rel="noopener" class="st-btn" style="display: inline-block; background-color: #09090b; color: #ffffff; border: 1px solid #09090b; border-radius: 12px; padding: 12px 26px; font-size: 14px; font-weight: 600; line-height: 1.2; text-decoration: none; box-shadow: 0 8px 20px -10px rgba(9, 9, 11, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.16);">{{ETIQUETA}}</a>
                    </td>
                  </tr>
                </table>
                """, Map.of("URL", urlSegura, "ETIQUETA", etiqueta));
    }

    private static String construirPlantillaMonocromo(String tituloPestana, String preheader,
                                                      String badge, String cuerpoHtml) {
        String logoHtml = LOGO_PNG_BYTES != null
                ? "<img src=\"cid:" + LOGO_CONTENT_ID + "\" width=\"22\" height=\"22\" alt=\"stoNcks\" style=\"display: inline-block; vertical-align: middle; margin-top: -2px; width: 22px; height: 22px; border: 0; outline: none; text-decoration: none;\">"
                : "<span class=\"st-ink\" style=\"font-size: 14px; font-weight: 700; line-height: 32px; color: #09090b;\">N</span>";

        String plantilla = """
                <!DOCTYPE html>
                <html lang="es" xmlns="http://www.w3.org/1999/xhtml">
                <head>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <meta http-equiv="X-UA-Compatible" content="IE=edge">
                  <meta name="x-apple-disable-message-reformatting">
                  <meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
                  <meta name="color-scheme" content="light dark">
                  <meta name="supported-color-schemes" content="light dark">
                  <title>{{TITLE}}</title>
                  <style>
                    :root {
                      color-scheme: light dark;
                      supported-color-schemes: light dark;
                    }
                    body, table, td, p, a {
                      -webkit-text-size-adjust: 100%;
                      -ms-text-size-adjust: 100%;
                    }
                    table, td {
                      mso-table-lspace: 0pt;
                      mso-table-rspace: 0pt;
                    }
                    img {
                      border: 0;
                      outline: none;
                      text-decoration: none;
                      -ms-interpolation-mode: bicubic;
                    }
                    a[x-apple-data-detectors],
                    .unstyle-auto-detected-links a,
                    #MessageViewBody a {
                      color: inherit !important;
                      text-decoration: none !important;
                      font-size: inherit !important;
                      font-family: inherit !important;
                      font-weight: inherit !important;
                      line-height: inherit !important;
                    }
                    @media (prefers-color-scheme: dark) {
                      .st-bg {
                        background-color: #09090b !important;
                      }
                      .st-card {
                        background-color: #111113 !important;
                        border-color: #27272a !important;
                        box-shadow: 0 24px 56px -22px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;
                      }
                      .st-header {
                        background-color: #111113 !important;
                        border-bottom-color: #222225 !important;
                      }
                      .st-logo-box {
                        background-color: #18181b !important;
                        border-color: #27272a !important;
                      }
                      .st-surface {
                        background-color: #18181b !important;
                        border-color: #27272a !important;
                        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
                      }
                      .st-chip {
                        background-color: #09090b !important;
                        border-color: #27272a !important;
                        color: #fafafa !important;
                      }
                      .st-badge {
                        background-color: #18181b !important;
                        border-color: #27272a !important;
                        color: #a1a1aa !important;
                      }
                      .st-divider {
                        border-bottom-color: #27272a !important;
                      }
                      .st-ink {
                        color: #fafafa !important;
                      }
                      .st-body {
                        color: #a1a1aa !important;
                      }
                      .st-muted {
                        color: #8e8e93 !important;
                      }
                      .st-btn {
                        background-color: #fafafa !important;
                        border-color: #fafafa !important;
                        color: #09090b !important;
                        box-shadow: 0 8px 20px -10px rgba(0, 0, 0, 0.6), inset 0 1px 0 #ffffff !important;
                      }
                      .st-icon-circle {
                        background-color: #111113 !important;
                        border-color: #3f3f46 !important;
                        color: #fafafa !important;
                      }
                      .st-icon-circle-solid {
                        background-color: #fafafa !important;
                        border-color: #fafafa !important;
                        color: #09090b !important;
                      }
                      .st-footer {
                        background-color: #0d0d0f !important;
                        border-top-color: #222225 !important;
                      }
                      .st-note-bar {
                        border-left-color: #fafafa !important;
                      }
                    }
                    @media only screen and (max-width: 520px) {
                      .st-outer-pad {
                        padding: 18px 10px 26px !important;
                      }
                      .st-card-pad {
                        padding-left: 20px !important;
                        padding-right: 20px !important;
                      }
                      .st-hero-title {
                        font-size: 20px !important;
                      }
                      .st-otp-code {
                        font-size: 30px !important;
                        letter-spacing: 8px !important;
                        padding-left: 8px !important;
                      }
                      .st-badge {
                        font-size: 10px !important;
                        padding: 4px 10px !important;
                      }
                    }
                  </style>
                </head>
                <body class="st-bg" bgcolor="#f4f4f5" style="margin: 0; padding: 0; width: 100% !important; background-color: #f4f4f5; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, Roboto, Helvetica, Arial, sans-serif; color: #09090b; -webkit-font-smoothing: antialiased;">
                  <div style="display: none; font-size: 1px; color: #f4f4f5; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all;">{{PREHEADER}}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="st-bg" bgcolor="#f4f4f5" style="width: 100%; background-color: #f4f4f5;">
                    <tr>
                      <td class="st-outer-pad" align="center" style="padding: 36px 14px 40px;">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width: 100%; max-width: 540px; margin: 0 auto;">
                          <tr>
                            <td>
                              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="st-card" bgcolor="#ffffff" style="width: 100%; border-collapse: separate; overflow: hidden; background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 22px; box-shadow: 0 20px 48px -22px rgba(9, 9, 11, 0.14), 0 2px 8px -2px rgba(9, 9, 11, 0.05), inset 0 1px 0 #ffffff;">
                                <tr>
                                  <td class="st-card-pad st-header" style="padding: 20px 28px; background-color: #ffffff; border-bottom: 1px solid #ececef;">
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                      <tr>
                                        <td valign="middle">
                                          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                            <tr>
                                              <td width="34" valign="middle">
                                                <div class="st-logo-box" style="width: 34px; height: 34px; border-radius: 10px; background-color: #fafafa; border: 1px solid #e4e4e7; text-align: center; line-height: 32px;">{{LOGO_HTML}}</div>
                                              </td>
                                              <td width="10" style="font-size: 1px; line-height: 1px;">&nbsp;</td>
                                              <td valign="middle">
                                                <span class="st-ink" style="font-size: 18px; font-weight: 700; letter-spacing: -0.03em; line-height: 1; color: #09090b;">stoNcks</span>
                                              </td>
                                            </tr>
                                          </table>
                                        </td>
                                        <td align="right" valign="middle">
                                          <span class="st-badge" style="display: inline-block; background-color: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 999px; padding: 5px 11px; font-size: 11px; font-weight: 600; color: #3f3f46; white-space: nowrap;">{{BADGE}}</span>
                                        </td>
                                      </tr>
                                    </table>
                                  </td>
                                </tr>
                                <tr>
                                  <td class="st-card-pad" style="padding: 28px 28px 30px;">
                                    {{CUERPO_HTML}}
                                  </td>
                                </tr>
                                <tr>
                                  <td class="st-card-pad st-footer" bgcolor="#fafafa" style="padding: 16px 28px; background-color: #fafafa; border-top: 1px solid #ececef; text-align: center;">
                                    <p class="st-muted" style="margin: 0; font-size: 12px; line-height: 1.5; color: #71717a;">
                                      Enviado autom&#225;ticamente por <strong class="st-ink" style="color: #09090b;">stoNcks</strong> &middot; No respondas a este correo.
                                    </p>
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>
                          <tr>
                            <td align="center" style="padding: 16px 12px 4px;">
                              <p class="st-muted" style="margin: 0; font-size: 11px; letter-spacing: 0.2px; color: #71717a;">
                                stoNcks &middot; stoncks.site
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """;

        return aplicarTokens(plantilla, Map.of(
                "TITLE", tituloPestana,
                "PREHEADER", preheader,
                "LOGO_HTML", logoHtml,
                "BADGE", badge,
                "CUERPO_HTML", cuerpoHtml
        ));
    }

    @FunctionalInterface
    private interface TareaCorreo {
        void ejecutar() throws MessagingException;
    }

    private static void ejecutarAsync(ServletContext ctx, String mensajeError, TareaCorreo tarea) {
        if (!estaConfigurado()) {
            return;
        }
        CompletableFuture.runAsync(() -> {
            ClassLoader previo = Thread.currentThread().getContextClassLoader();
            Thread.currentThread().setContextClassLoader(ServicioCorreo.class.getClassLoader());
            try {
                tarea.ejecutar();
            } catch (MessagingException e) {
                if (ctx != null) {
                    ctx.log(mensajeError, e);
                }
            } finally {
                Thread.currentThread().setContextClassLoader(previo);
            }
        });
    }

    private static void enviarCorreo(String destinatario, String asunto, String textoPlano, String html)
            throws MessagingException {
        String pass = System.getenv("SMTP_PASSWORD");
        if (esVacio(pass)) {
            throw new MessagingException("Variable de entorno SMTP_PASSWORD no configurada.");
        }

        String host = valorO(System.getenv("SMTP_HOST"), DEFAULT_HOST);
        String port = valorO(System.getenv("SMTP_PORT"), DEFAULT_PORT);
        String user = valorO(System.getenv("SMTP_USER"), DEFAULT_USER);
        String from = valorO(System.getenv("SMTP_FROM"), DEFAULT_FROM);
        String fromName = valorO(System.getenv("SMTP_FROM_NAME"), DEFAULT_FROM_NAME);

        Properties props = new Properties();
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.host", host);
        props.put("mail.smtp.port", port);
        props.put("mail.smtp.connectiontimeout", "10000");
        props.put("mail.smtp.timeout", "10000");
        props.put("mail.smtp.writetimeout", "10000");

        if ("465".equals(port)) {
            props.put("mail.smtp.ssl.enable", "true");
        } else {
            props.put("mail.smtp.starttls.enable", "true");
            props.put("mail.smtp.starttls.required", "true");
        }

        Session session = Session.getInstance(props, new Authenticator() {
            @Override
            protected PasswordAuthentication getPasswordAuthentication() {
                return new PasswordAuthentication(user, pass.trim());
            }
        });

        MimeMessage message = construirMensaje(session, from, fromName, destinatario, asunto, textoPlano, html);
        Transport.send(message);
    }

    static MimeMessage construirMensaje(Session session, String from, String fromName,
                                        String destinatario, String asunto,
                                        String textoPlano, String html) throws MessagingException {
        if (esVacio(destinatario)) {
            throw new MessagingException("Destinatario de correo vacío.");
        }
        MimeMessage message = new MimeMessage(session);
        try {
            message.setFrom(new InternetAddress(from, fromName, "UTF-8"));
        } catch (UnsupportedEncodingException e) {
            message.setFrom(new InternetAddress(from));
        }
        message.setReplyTo(InternetAddress.parse(from));
        message.setRecipients(Message.RecipientType.TO, InternetAddress.parse(destinatario.trim()));
        message.setSubject(asunto, "UTF-8");

        MimeMultipart alternative = new MimeMultipart("alternative");

        MimeBodyPart textPart = new MimeBodyPart();
        textPart.setText(textoPlano == null ? "" : textoPlano, "UTF-8");
        alternative.addBodyPart(textPart);

        MimeBodyPart htmlPart = new MimeBodyPart();
        htmlPart.setContent(html, "text/html; charset=UTF-8");

        if (LOGO_PNG_BYTES != null) {
            MimeMultipart related = new MimeMultipart("related");
            related.addBodyPart(htmlPart);

            MimeBodyPart logoPart = new MimeBodyPart();
            logoPart.setDataHandler(new DataHandler(new ByteArrayDataSource(LOGO_PNG_BYTES, "image/png")));
            logoPart.setContentID("<" + LOGO_CONTENT_ID + ">");
            logoPart.setDisposition(Part.INLINE);
            logoPart.setFileName("stoncks-logo.png");
            logoPart.setHeader("Content-Type", "image/png; name=\"stoncks-logo.png\"");
            related.addBodyPart(logoPart);

            MimeBodyPart relatedWrapper = new MimeBodyPart();
            relatedWrapper.setContent(related);
            alternative.addBodyPart(relatedWrapper);
        } else {
            alternative.addBodyPart(htmlPart);
        }

        message.setContent(alternative);
        message.saveChanges();
        return message;
    }

    private static String aplicarTokens(String template, Map<String, String> tokens) {
        Matcher matcher = TOKEN_PATTERN.matcher(template);
        StringBuilder sb = new StringBuilder(template.length() + 128);
        while (matcher.find()) {
            String key = matcher.group(1);
            String value = tokens.getOrDefault(key, "");
            matcher.appendReplacement(sb, Matcher.quoteReplacement(value));
        }
        matcher.appendTail(sb);
        return sb.toString();
    }

    private static String normalizarUrlSegura(String urlLogin) {
        String candidata = esVacio(urlLogin) ? valorO(System.getenv("APP_URL"), DEFAULT_LOGIN_URL) : urlLogin.trim();
        String lower = candidata.toLowerCase(Locale.ROOT);
        if (lower.startsWith("https://") || lower.startsWith("http://")) {
            return candidata;
        }
        String envUrl = System.getenv("APP_URL");
        if (!esVacio(envUrl)) {
            String envClean = envUrl.trim();
            String envLower = envClean.toLowerCase(Locale.ROOT);
            if (envLower.startsWith("https://") || envLower.startsWith("http://")) {
                return envClean;
            }
        }
        return DEFAULT_LOGIN_URL;
    }

    private static byte[] cargarRecursoClasspath(String ruta) {
        try (InputStream in = ServicioCorreo.class.getResourceAsStream(ruta)) {
            if (in == null) {
                return null;
            }
            return in.readAllBytes();
        } catch (IOException e) {
            return null;
        }
    }

    private static boolean esVacio(String s) {
        return s == null || s.isBlank();
    }

    private static String valorO(String s, String defecto) {
        return esVacio(s) ? defecto : s.trim();
    }

    private static String escaparHtml(String texto) {
        if (texto == null) {
            return "";
        }
        return texto
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
