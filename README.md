# 🏠 Alquileres de Santa Cruz — Comparador inteligente de departamentos

Aplicación de análisis del mercado de alquileres de departamentos en Santa Cruz de la Sierra, Bolivia. Ayuda a encontrar la mejor opción cruzando **precio, ubicación, metros cuadrados, amoblado y términos de contrato** (mes adelantado, garantía, comisión de agencia).

## Qué hace

A partir de anuncios en texto libre (Facebook Marketplace, portales inmobiliarios), extrae y estructura automáticamente:

- 📍 **Zona / barrio** (Equipetrol, Las Palmas, Urbarí, Zona Norte…) y **anillo**
- 📐 **Metros²**, 🛏️ **dormitorios**, 🚿 **baños**
- 🛋️ **Amoblado / sin amoblar** (con manejo de negaciones lingüísticas)
- 🚗 **Garaje**, tipo de propiedad (departamento / casa / monoambiente / oficina / penthouse)
- 📄 **Términos del contrato**: meses de adelanto, meses de garantía, comisión inmobiliaria
- 💰 **Precio** (Bs / USD, con conversión configurable)

## Capacidades analíticas

- **Ranking de mejores ofertas** por menor precio por m² (Bs/m²)
- Alquiler promedio y precio por m² **por zona**
- Filtros combinables: zona, tipo, dormitorios, amoblado, precio máximo, m² mínimo
- Importación de datos (Excel / CSV / JSON) con de-duplicación por URL
- Edición y eliminación manual de anuncios con lista de exclusión

## Stack técnico

- **Next.js 14** (App Router), TypeScript, Tailwind CSS, Recharts
- **Supabase** (PostgreSQL) con histórico de precios automático
- Motor de extracción por reglas (regex en español) específico del dominio inmobiliario boliviano
- **Deploy**: Vercel

---

*Proyecto hermano de [iphone-marketplace-scz](https://github.com/marcelro-hub/iphone-marketplace-scz): la misma arquitectura de inteligencia de mercado aplicada a un rubro distinto. Desarrollado con asistencia de IA (Claude).*
