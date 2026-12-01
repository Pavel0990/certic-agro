# Histórico de revisiones de QA (no normativo)

Estos documentos los produjo la revisión de QA (Codex) el 1-dic-2026. **No son la fuente de verdad.**
La fuente única es `certic-agro-estructura.md` (v5) + `supabase/`.

| Archivo | Qué era | Qué pasó con su contenido |
|---|---|---|
| `codex-certic-agro-estructura.md` | Arquitectura alternativa de QA | Lo útil se integró en la v5. Ver `docs/respuesta-revision-codex.md` |
| `codex-seguridad-y-operacion.md` | Roles, auditoría, redundancia y recuperación | Para el piloto aplican D21–D25 de la v5. El modelo completo de roles y retención es para antes del registro público |
| `codex-acta-qa-para-desarrollo.md` | Acta con matriz V01–V15 | La matriz sigue como guía para el piloto y el registro público (D25). La entrega 1 coincide con la v5 |
| `codex-contrato-relacional.sql` | Ensayo con tablas temporales (16 casos) | Reemplazado por `supabase/tests/contrato.sql` (34 casos **sobre la migración real**). Su control negativo se adoptó |

`docs/revision-de-produccion-para-claude.md` y `output/` también son históricos.
