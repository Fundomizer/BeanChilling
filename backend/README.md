# Setup

## MySQL database

**Prerequisites**:

- MySQL installed and running
- Have your Python virtual environemtn setup, `python -m venv .env`
- Activiate your environment, run `.env/Scripts/activate`

**Steps**:

1. Create an empty database (e.g. "beanchilling").

2. Install requirements

```
pip install -r requirements.txt
```

3. Run the command below. This will install the database information from the Python files under `models/`

```
flask --app run:server db upgrade
```

Make sure that the database name matches the Database URL. See [config.py](./app/config.py), find `SQLALCHEMY_DATABASE_URI`.

```python
SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL", "mysql+pymysql://root:@localhost:3306/beanchilling" # <---- Modify this
    )
```
