# Instrucciones para la IA

- Siempre preguntar al usuario antes de implementar algo.
- Todos los diseños deben basarse en Vertical Slice Architecture: organizar el código por funcionalidad (cada slice contiene su UI, lógica y acceso a datos), no por capas técnicas.
- Los componentes reutilizables se tienen que crear dentro de la carpeta `components/shared`.
- La aplicación web debe ser una PWA (configurada con `@vite-pwa/sveltekit` en `vite.config.ts`).
- Los datos se guardan en una base local con RxDB (almacenamiento Dexie/IndexedDB), pensada para sincronizar con un servidor en el futuro. La base compartida está en `src/lib/shared/db` y cada slice vive en `src/lib/features/<slice>` con su propio esquema, registrándolo con `registerCollections`. Los documentos usan UUID generado en el cliente, `updatedAt` y borrado lógico (`_deleted`). La base solo se usa en el navegador (nunca en SSR).
- Siempre priorizar soluciones probadas y claras sobre soluciones muy innovadoras, salvo que el usuario lo apruebe.
- Cuando se cree un nuevo archivo, agregar una descripcion con una breve descripcion 
- Evitar crear muchos archivos pequeños que compliquen que el usuario entender el codigo


## Requerimientos

- Usar docs/REQUIREMENTS.md como fuente de verdad de los requerimientos de negocio (el "que")
- Usar docs/IMPLEMENTATION.md como fuente de verdad de las decisiones tecnicas (el "como")
- Consultar docs/pages_req.md (paginas, rutas y acceso), docs/entidades_req.md (entidades) y docs/header_req.md (header) como fuente de verdad de los requerimientos. Los escriben solo personas: la IA los lee pero no los modifica
- Si otro documento o el codigo contradice a alguno de estos tres, mandan ellos: avisar al usuario de la diferencia