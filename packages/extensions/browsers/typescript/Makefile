BUILD = .build
V3 = dist/v3
ARTIFACTS = ../download
NAME = open-snap
UNAME_S := $(shell uname -s)
ifeq ($(UNAME_S),Linux)
  CHROME := google-chrome
else
  CHROME := "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
endif

.PHONY: build package zip crx lint lint-check typecheck test test-coverage format format-check icons clean

# Build each extension entry as an IIFE with Vite, then assemble the Chromium MV3 directory.
build: typecheck
	pnpm exec rimraf $(BUILD) $(V3)
	ENTRY=content pnpm exec vite build
	ENTRY=background pnpm exec vite build
	ENTRY=offscreen pnpm exec vite build
	mkdir -p $(V3)
	cp $(BUILD)/content/index.js $(V3)/content.js
	cp $(BUILD)/background/index.js $(V3)/background.js
	cp $(BUILD)/offscreen/index.js $(V3)/offscreen.js
	cp public/manifest/v3/manifest.json $(V3)/manifest.json
	cp public/offscreen.html $(V3)/offscreen.html
	cp -R public/icons $(V3)/
	test -f $(V3)/manifest.json
	test -f $(V3)/background.js
	test -f $(V3)/content.js
	test -f $(V3)/offscreen.html
	test -f $(V3)/offscreen.js

# Package the MV3 build into ../download/. The zip name is stable because the
# landing page and latest-release workflow link to open-snap-chromium.zip.
package: build zip crx

zip:
	mkdir -p $(ARTIFACTS)
	rm -f $(ARTIFACTS)/$(NAME)-chromium.zip
	cd $(V3) && zip -qr $(CURDIR)/$(ARTIFACTS)/$(NAME)-chromium.zip .

crx:
	@if command -v $(CHROME) >/dev/null 2>&1; then \
		mkdir -p $(ARTIFACTS); \
		rm -f $(ARTIFACTS)/$(NAME)-chromium.crx $(V3).crx $(V3).pem; \
		$(CHROME) --pack-extension=$(CURDIR)/$(V3); \
		mv $(V3).crx $(ARTIFACTS)/$(NAME)-chromium.crx; \
		rm -f $(V3).pem; \
	else \
		echo "Warning: Chrome not found at $(CHROME). Skipping CRX packaging."; \
	fi

lint:
	pnpm exec eslint . --fix

lint-check:
	pnpm exec eslint .

typecheck:
	pnpm exec tsc -p tsconfig.json --noEmit

test:
	pnpm exec vitest run

test-coverage:
	pnpm exec vitest run --coverage

format:
	pnpm exec prettier --cache --write .

format-check:
	pnpm exec prettier --cache --check .

icons:
	python3 scripts/generate_icons.py

clean:
	pnpm exec rimraf $(BUILD) dist coverage
