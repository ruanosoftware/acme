# Instrucciones para la IA

- Siempre preguntar al usuario antes de implementar algo.
- Todos los diseños deben basarse en Vertical Slice Architecture: organizar el código por funcionalidad (cada slice contiene su UI, lógica y acceso a datos), no por capas técnicas.
- Los componentes reutilizables se tienen que crear dentro de la carpeta `components/shared`.
- La aplicación web debe ser una PWA (configurada con `@vite-pwa/sveltekit` en `vite.config.ts`).
- Los datos se guardan en una base local con RxDB (almacenamiento Dexie/IndexedDB), pensada para sincronizar con un servidor en el futuro. La base compartida está en `src/lib/shared/db` y cada slice vive en `src/lib/features/<slice>` con su propio esquema, registrándolo con `registerCollections`. Los documentos usan UUID generado en el cliente, `updatedAt` y borrado lógico (`_deleted`). La base solo se usa en el navegador (nunca en SSR).
