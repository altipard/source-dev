<?php

declare(strict_types=1);

// Monaco 0.56 erzeugt seinen Kern-Worker (editorWorkerService) ueber einen
// eigenen Descriptor, der die URL aus import.meta.url ableitet und den Worker
// mit type="module" startet. Dieser Pfad fragt MonacoEnvironment NICHT.
// Ein klassisches Script-Tag (Util::addScript) laesst import.meta leer, der
// Worker scheitert, und Monaco faellt still auf den Hauptthread zurueck.
// Deshalb wird das Bundle als ES-Modul eingebunden.
/** @var array{mainScript: string} $_ */
$mainScript = $_['mainScript'];
?>
<style>
	#source-spike { position: absolute; inset: 0; display: flex; flex-direction: column; }
	#source-status { padding: 12px 16px; font-family: var(--font-face, sans-serif); font-size: 14px;
		border-bottom: 1px solid var(--color-border, #ddd); background: var(--color-main-background, #fff);
		color: var(--color-main-text, #222); max-height: 45%; overflow: auto; }
	#source-status .verdict { font-weight: 700; }
	#source-status.pass .verdict { color: #2d7d46; }
	#source-status.fail .verdict { color: #c9211e; }
	#source-status ul { margin: 6px 0 0; padding-left: 18px; font-family: monospace; font-size: 12px; }
	#source-editor { flex: 1 1 auto; min-height: 0; }
</style>

<div id="source-spike">
	<div id="source-status" role="status">Initialisiere …</div>
	<div id="source-editor"></div>
</div>

<?php emit_script_tag($mainScript, '', 'module'); ?>
