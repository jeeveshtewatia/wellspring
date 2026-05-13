CREATE DATABASE wellspring_test
  WITH OWNER = wellspring
  ENCODING = 'UTF8'
  LC_COLLATE = 'en_US.utf8'
  LC_LOCALE = 'en_US.utf8'
  TEMPLATE = template0;

GRANT ALL PRIVILEGES ON DATABASE wellspring_test TO wellspring;
