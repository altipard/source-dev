<?php

declare(strict_types=1);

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
	<div id="source-status" role="status">Loading…</div>
	<div id="source-editor"></div>
</div>

<?php
// Must be a module: Monaco's core worker resolves its URL via import.meta.url,
// which classic script tags leave empty. Rules out Util::addScript().
emit_script_tag($mainScript, '', 'module');
