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
				<span id="source-status"></span>
				<button id="source-save" type="button" class="primary" hidden disabled></button>
			</span>
		</div>
		<div id="source-editor"></div>
		<div id="source-conflict" hidden>
			<div id="source-conflict-bar">
				<span id="source-conflict-text"></span>
				<span id="source-conflict-actions">
					<button id="source-take-theirs" type="button"></button>
					<button id="source-keep-mine" type="button" class="primary"></button>
				</span>
			</div>
			<div id="source-diff"></div>
		</div>
		<div id="source-ask" hidden>
			<div id="source-ask-box" role="dialog" aria-modal="true" aria-labelledby="source-ask-text">
				<p id="source-ask-text"></p>
				<div id="source-ask-actions">
					<button id="source-ask-cancel" type="button"></button>
					<button id="source-ask-discard" type="button"></button>
					<button id="source-ask-save" type="button" class="primary"></button>
				</div>
			</div>
		</div>
	</div>
</div>
