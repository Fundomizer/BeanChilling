from app import create_app

server = create_app()

if __name__ == "__main__":
    # Lets `python run.py` start the dev server directly, in addition to the
    # `flask --app run:server run --reload` workflow in the README -- both
    # now work, since `server` is still a module-level Flask instance.
    server.run(debug=True)
