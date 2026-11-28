<?php

declare(strict_types=1);
?>
<div id="app-content">
	<div id="source-app">
		<div id="source-bar">
			<span id="source-left">
				<button id="source-back" type="button" hidden></button>
				<span id="source-name"></span>
			</span>
			<span id="source-right">
				<span id="source-status" role="status"></span>
				<button id="source-settings" type="button" aria-haspopup="dialog" hidden></button>
				<button id="source-save" type="button" class="primary" hidden disabled></button>
			</span>
		</div>

		<!-- Carries what must interrupt: a refused save, a conflict. -->
		<span id="source-announce" role="alert" class="source-visually-hidden"></span>

		<p id="source-tab-hint" class="source-visually-hidden"></p>
		<div id="source-editor"></div>
		<footer id="source-statusbar" aria-label="Editor status" hidden>
			<span data-item="cursor" title="Line and column"></span>
			<span data-item="indentation" title="Indentation"></span>
			<span data-item="encoding" title="Encoding">UTF-8</span>
			<span data-item="eol" title="Line endings"></span>
			<span data-item="language" title="Language"></span>
		</footer>

		<section id="source-conflict" hidden tabindex="-1" aria-labelledby="source-conflict-text">
			<div id="source-conflict-bar">
				<span id="source-conflict-text"></span>
				<span id="source-conflict-actions">
					<button id="source-take-theirs" type="button"></button>
					<button id="source-keep-mine" type="button" class="primary"></button>
				</span>
			</div>
			<p id="source-diff-summary">
				<span id="source-diff-count"></span>
				<span id="source-diff-hint"></span>
			</p>
			<div id="source-diff"></div>
		</section>

		<dialog id="source-settings-dialog" aria-labelledby="source-settings-title">
			<h2 id="source-settings-title"></h2>
			<label id="source-theme-label" for="source-theme"></label>
			<select id="source-theme"></select>
			<p id="source-settings-status" role="status"></p>
			<div class="source-dialog-actions">
				<button id="source-settings-close" type="button"></button>
			</div>
		</dialog>

		<dialog id="source-ask" role="alertdialog" aria-labelledby="source-ask-text">
			<p id="source-ask-text"></p>
			<div id="source-ask-actions">
				<button id="source-ask-cancel" type="button" autofocus></button>
				<button id="source-ask-discard" type="button"></button>
				<button id="source-ask-save" type="button" class="primary"></button>
			</div>
		</dialog>
	</div>
</div>
