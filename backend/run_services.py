import subprocess
import sys
import os
import time

def main():
    base_dir = os.path.abspath(os.path.dirname(__file__))
    services = [
        ("input_service", "8001"),
        ("llm_service", "8002"),
        ("mail_service", "8003"),
    ]

    processes = []
    print("Starting all microservices...")
    
    for service_name, port in services:
        service_path = os.path.join(base_dir, "services", service_name)
        print(f"-> Starting {service_name} on port {port}...")
        
        # Launch using the current Python executable to run main.py in its respective folder
        p = subprocess.Popen(
            [sys.executable, "main.py"],
            cwd=service_path
        )
        processes.append(p)
        time.sleep(0.5)  # Brief delay to stagger console output startup

    print("\nAll services started! Press Ctrl+C to terminate all servers concurrently.\n")
    
    try:
        # Keep launcher running while child processes are alive
        while True:
            alive = [p.poll() is None for p in processes]
            if not any(alive):
                print("All services have exited.")
                break
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n[Ctrl+C] Terminating all services...")
        for p in processes:
            if p.poll() is None:
                p.terminate()
        
        # Wait for processes to exit cleanly
        for p in processes:
            p.wait()
        print("All services stopped successfully.")

if __name__ == "__main__":
    main()
