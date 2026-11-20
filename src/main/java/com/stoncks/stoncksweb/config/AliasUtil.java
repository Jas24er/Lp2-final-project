package com.stoncks.stoncksweb.config;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Utilidad para normalizar y componer identificadores de usuario con el formato {@code alias.empresa}.
 */
public final class AliasUtil {

    public static final int MIN_SEGMENTO = 2;
    public static final int MAX_PREFIJO_ALIAS = 29;
    public static final int MAX_SUFIJO_EMPRESA = 20;

    private static final Pattern PATRON_DIACRITICOS = Pattern.compile("\\p{M}+");
    private static final Pattern PATRON_NO_ALNUM = Pattern.compile("[^a-z0-9]");
    private static final Pattern PATRON_SUFIJOS_LEGALES = Pattern.compile(
            "(?i)(?:^|[\\s,.-]+)(?:s\\.?\\s*de\\s*r\\.?\\s*l\\.?(?:\\s+de\\s+c\\.?\\s*v\\.?)?"
                    + "|s\\.?\\s*a\\.?\\s*p\\.?\\s*i\\.?(?:\\s+de\\s+c\\.?\\s*v\\.?)?"
                    + "|s\\.?\\s*a\\.?\\s*s\\.?(?:\\s+de\\s+c\\.?\\s*v\\.?)?"
                    + "|s\\.?\\s*a\\.?(?:\\s+de\\s+c\\.?\\s*v\\.?)?"
                    + "|s\\.?\\s*r\\.?\\s*l\\."
                    + "|s\\.?\\s*c\\.?"
                    + "|c\\.?\\s*v\\.?"
                    + "|ltda\\.?"
                    + "|llc"
                    + "|inc\\.?"
                    + "|corp\\.?"
                    + "|ltd\\.?)\\s*$"
    );
    private static final Pattern PATRON_ALIAS_COMPLETO = Pattern.compile("^[a-z0-9]{2,29}\\.[a-z0-9]{2,20}$");

    private AliasUtil() {
    }

    public static String sanitizarSegmento(String texto, int maxLen) {
        if (texto == null || texto.isBlank() || maxLen <= 0) {
            return "";
        }
        String nfd = Normalizer.normalize(texto.trim(), Normalizer.Form.NFD);
        String sinAcentos = PATRON_DIACRITICOS.matcher(nfd).replaceAll("");
        String alnum = PATRON_NO_ALNUM.matcher(sinAcentos.toLowerCase(Locale.ROOT)).replaceAll("");
        return alnum.length() > maxLen ? alnum.substring(0, maxLen) : alnum;
    }

    public static String slugificarEmpresa(String nombreEmpresa) {
        if (nombreEmpresa == null || nombreEmpresa.isBlank()) {
            return "";
        }
        String limpio = Normalizer.normalize(nombreEmpresa.trim(), Normalizer.Form.NFD);
        limpio = PATRON_DIACRITICOS.matcher(limpio).replaceAll("").toLowerCase(Locale.ROOT);

        String previo;
        do {
            previo = limpio;
            limpio = PATRON_SUFIJOS_LEGALES.matcher(limpio).replaceAll("").trim();
        } while (!limpio.equals(previo));

        String slug = sanitizarSegmento(limpio, MAX_SUFIJO_EMPRESA);
        if (slug.isEmpty()) {
            slug = sanitizarSegmento(nombreEmpresa, MAX_SUFIJO_EMPRESA);
        }
        return slug;
    }

    public static String resolverSufijoEmpresa(String aliasAdmin, String nombreEmpresa) {
        if (aliasAdmin != null) {
            int punto = aliasAdmin.lastIndexOf('.');
            if (punto >= 0 && punto + 1 < aliasAdmin.length()) {
                String sufijo = sanitizarSegmento(aliasAdmin.substring(punto + 1), MAX_SUFIJO_EMPRESA);
                if (sufijo.length() >= MIN_SEGMENTO) {
                    return sufijo;
                }
            }
        }
        return slugificarEmpresa(nombreEmpresa);
    }

    public static String extraerPrefijo(String aliasOPrefijo) {
        if (aliasOPrefijo == null || aliasOPrefijo.isBlank()) {
            return "";
        }
        String limpio = aliasOPrefijo.trim();
        int punto = limpio.indexOf('.');
        String base = punto >= 0 ? limpio.substring(0, punto) : limpio;
        return sanitizarSegmento(base, MAX_PREFIJO_ALIAS);
    }

    public static String componerAlias(String prefijoOCompleto, String sufijoEmpresa) {
        String pref = extraerPrefijo(prefijoOCompleto);
        String suf = sanitizarSegmento(sufijoEmpresa, MAX_SUFIJO_EMPRESA);
        if (pref.isEmpty() || suf.isEmpty()) {
            return "";
        }
        return pref + "." + suf;
    }

    public static boolean esAliasCompletoValido(String alias) {
        return alias != null && alias.length() <= 50 && PATRON_ALIAS_COMPLETO.matcher(alias).matches();
    }
}
