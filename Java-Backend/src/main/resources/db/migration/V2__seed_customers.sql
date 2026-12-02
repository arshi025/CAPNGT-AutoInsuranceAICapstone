-- Passwords: alice.training / Training-Alice-1, bob.training / Training-Bob-1 (BCrypt cost 10)
INSERT INTO customer (username, display_name, password_hash) VALUES
 ('alice.training', 'Alice Example', '$2a$10$O6tzWWMzfhiOAlARSlVB/OQFSoy3mRWYyz59DiQFVwXwaor2V/n5.'),
 ('bob.training',   'Bob Sample',    '$2a$10$X7MKPsbzgURJHBEhQd/nrehRWSO2HDACaITbRSmo1oHoZ2uHczZGe');
