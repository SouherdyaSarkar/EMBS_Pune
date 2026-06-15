.PHONY: run install help

help:
	@echo "=========================================================="
	@echo "Cross-Lingual Med Microservices Makefile"
	@echo "=========================================================="
	@echo "Commands:"
	@echo "  make run      - Run all 3 microservices concurrently"
	@echo "  make install  - Install dependencies for all services"
	@echo "=========================================================="

run:
	python run_services.py

install:
	@echo "Installing dependencies for input_service..."
	pip install -r services/input_service/requirements.txt
	@echo "Installing dependencies for llm_service..."
	pip install -r services/llm_service/requirements.txt
	@echo "Installing dependencies for mail_service..."
	pip install -r services/mail_service/requirements.txt
