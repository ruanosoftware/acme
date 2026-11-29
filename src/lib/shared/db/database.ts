import {
	createRxDatabase,
	addRxPlugin,
	type RxCollectionCreator,
	type RxDatabase,
	type RxStorage
} from 'rxdb/plugins/core';
import { getRxStorageDexie } from 'rxdb/plugins/storage-dexie';

const DB_NAME = 'acme';

let dbPromise: Promise<RxDatabase> | undefined;

async function createDatabase(): Promise<RxDatabase> {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	let storage: RxStorage<any, any> = getRxStorageDexie();

	// En desarrollo, RxDB valida esquemas y muestra errores descriptivos.
	if (import.meta.env.DEV) {
		const { RxDBDevModePlugin } = await import('rxdb/plugins/dev-mode');
		const { wrappedValidateAjvStorage } = await import('rxdb/plugins/validate-ajv');
		addRxPlugin(RxDBDevModePlugin);
		storage = wrappedValidateAjvStorage({ storage });
	}

	return createRxDatabase({ name: DB_NAME, storage });
}

/**
 * Devuelve la base de datos local (singleton). Solo funciona en el navegador:
 * llámala desde `onMount`, `$effect` o código que corra en el cliente.
 */
export function getDatabase(): Promise<RxDatabase> {
	if (import.meta.env.SSR) {
		throw new Error('La base de datos local solo está disponible en el navegador.');
	}
	dbPromise ??= createDatabase();
	return dbPromise;
}

/**
 * Registra las colecciones de un slice. Cada slice define su propio esquema
 * y llama a esta función; es seguro llamarla varias veces con la misma colección.
 */
export async function registerCollections(collections: Record<string, RxCollectionCreator>) {
	const db = await getDatabase();
	const pending = Object.fromEntries(
		Object.entries(collections).filter(([name]) => !db.collections[name])
	);
	if (Object.keys(pending).length > 0) {
		await db.addCollections(pending);
	}
	return db;
}
