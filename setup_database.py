#!/usr/bin/env python3
"""
Database setup script for SafeText Guardian
Choose between fresh installation or updating existing database
"""

import sys
import os

def main():
    """Main setup function."""
    print("🚀 SafeText Guardian Database Setup")
    print("=" * 50)
    print()
    print("Choose your setup option:")
    print("1. Fresh installation (create all tables and sample data)")
    print("2. Update existing database (add class management tables)")
    print("3. Exit")
    print()
    
    while True:
        try:
            choice = input("Enter your choice (1-3): ").strip()
            
            if choice == "1":
                print("\n🔄 Running fresh database installation...")
                os.system("python init_database.py")
                break
            elif choice == "2":
                print("\n🔄 Updating existing database...")
                os.system("python update_database.py")
                break
            elif choice == "3":
                print("👋 Goodbye!")
                sys.exit(0)
            else:
                print("❌ Invalid choice. Please enter 1, 2, or 3.")
        except KeyboardInterrupt:
            print("\n👋 Setup cancelled.")
            sys.exit(0)
        except Exception as e:
            print(f"❌ Error: {e}")

if __name__ == "__main__":
    main()
