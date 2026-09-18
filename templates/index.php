<?php

declare(strict_types=1);
?>
<div id="app-content">
	<div id="source-app">
		<div id="source-bar">
			<span id="source-name"></span>
			<span id="source-status"></span>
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
	</div>
</div>
