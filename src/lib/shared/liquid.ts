// Motor Liquid compartido (liquidjs). Expone render() para convertir una plantilla
// Liquid + datos en texto/HTML. Cualquier slice puede usarlo; no depende del DOM ni de la base.
import { Liquid } from 'liquidjs';

const engine = new Liquid({
	outputEscape: 'escape', // escapa {{ variables }} por defecto; usar | raw para HTML confiable
	strictVariables: false,
	strictFilters: false
});

export function render(template: string, data: Record<string, unknown> = {}): Promise<string> {
	return engine.parseAndRender(template, data);
}
