INSERT INTO users(id,email,password_hash,display_name) VALUES('prior','prior@example.invalid','dummy','Ficticio');
INSERT INTO organizations(id,name,slug,owner_user_id,verified) VALUES('legacy','Anterior','legacy','prior',1);
INSERT INTO events(id,title,organization_id) VALUES('past','Archivo','legacy');
