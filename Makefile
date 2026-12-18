SSH_HOST=salixos.org
SSH_PORT=22
SSH_USER=web
SSH_TARGET_DIR=/srv/www/packages.salixos.org
NGINX_PORT ?= 3001
DIST_DIR=dist

.PHONY: build
build:
	rm -rf $(DIST_DIR)
	mkdir -p $(DIST_DIR)
	git worktree prune
	rm -rf .git/worktrees/$(DIST_DIR)/
	git fetch origin $(DIST_DIR) || \
		echo "Could not update origin/$(DIST_DIR), using the local copy"
	git worktree add -B $(DIST_DIR) $(DIST_DIR) origin/$(DIST_DIR)
	rm -rf $(DIST_DIR)/*
	$(MAKE) js
	$(MAKE) css
	$(MAKE) html
	cp -r fonts $(DIST_DIR)/
	cp -r img $(DIST_DIR)/
	cp favicon/* $(DIST_DIR)/
	touch $(DIST_DIR)/.nojekyll $(DIST_DIR)/.keep
	printf packages.salixos.org > $(DIST_DIR)/CNAME

.PHONY: js
js:
	npx babel -o $(DIST_DIR)/site.js \
		src/Route.js \
		src/Search.js \
		src/Fetch.js \
		src/Screen.js \
		src/Repo.js \
		src/RepoList.js \
		src/Router.js \
		src/RepoManager.js \
		src/Action.js \
		src/init.js

.PHONY: css
css:
	npx minify src/site.css > $(DIST_DIR)/site.css

.PHONY: html
html:
	npx minify src/index.html > $(DIST_DIR)/index.html

.PHONY: test
test:
	node --test test/*.test.js

.PHONY: upload
upload: build
	rsync -e "ssh -p $(SSH_PORT)" \
		-avz \
		--delete $(DIST_DIR)/ \
		$(SSH_USER)@$(SSH_HOST):$(SSH_TARGET_DIR)/

.PHONY: serve
serve:
	docker run --rm -p $(NGINX_PORT):80 \
		--name packages.salixos.org \
		-v $$(pwd)/$(DIST_DIR):/usr/share/nginx/html:ro \
		nginx:stable-alpine

.PHONY: serve-local
serve-local:
	python3 -m http.server $(NGINX_PORT) --bind 127.0.0.1 -d $(DIST_DIR)

publish: build
	cd $(DIST_DIR) && \
	git add --all && \
	git commit -m "Publish on `LANG=C.utf8 date`" && \
	git push -u origin $(DIST_DIR)
