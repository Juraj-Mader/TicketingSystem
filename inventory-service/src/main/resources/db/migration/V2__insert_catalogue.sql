-- The catalogue the website shows: real venues in Slovakia and Czechia, invented events.
-- Event 1 keeps the numbers of the original sample event (22,000 tickets at 99.99).

INSERT INTO venue (id, name, address, city, country, total_capacity) VALUES
    (1,  'Tehelné pole',                 'Viktora Tegelhoffa 4',  'Bratislava', 'SK', 22500),
    (2,  'Zimný štadión Ondreja Nepelu', 'Odbojárov 9',           'Bratislava', 'SK', 10055),
    (3,  'Steel Aréna',                  'Nerudova 12',           'Košice',     'SK',  8378),
    (4,  'Slovenské národné divadlo',    'Pribinova 17',          'Bratislava', 'SK',   900),
    (5,  'Letisko Trenčín',              'Areál letiska',         'Trenčín',    'SK', 30000),
    (6,  'Forum Karlín',                 'Pernerova 51',          'Praha',      'CZ',  3000),
    (7,  'O2 arena',                     'Českomoravská 2345/17', 'Praha',      'CZ', 18000),
    (8,  'Janáčkovo divadlo',            'Rooseveltova 31',       'Brno',       'CZ',  1100),
    (9,  'Hala Rondo',                   'Křídlovická 34',        'Brno',       'CZ',  7700),
    (10, 'Lucerna',                      'Vodičkova 36',          'Praha',      'CZ',  2500),
    (11, 'Dolní Vítkovice',              'Ruská 2993',            'Ostrava',    'CZ', 25000);

INSERT INTO event (id, name, category, starts_at, venue_id, total_capacity, left_capacity, ticket_price) VALUES
    (1,  'Northbound Echoes',                     'CONCERT',  '2027-06-12 19:30:00', 1,  22000, 22000,  99.99),
    (2,  'Danube Classic: All-Star Hockey Night', 'SPORT',    '2027-01-23 17:00:00', 2,  10000, 10000,  34.00),
    (3,  'Steel City Derby',                      'SPORT',    '2027-02-27 18:00:00', 3,   8000,  8000,  22.50),
    (4,  'Hrom a ticho',                          'THEATRE',  '2027-02-14 19:00:00', 4,    850,   850,  28.00),
    (5,  'Midsummer Frequencies',                 'FESTIVAL', '2027-07-08 12:00:00', 5,  30000, 30000, 129.00),
    (6,  'Velvet Static',                         'CONCERT',  '2027-03-05 20:00:00', 6,   3000,  3000,  45.00),
    (7,  'Orchestra of Lights',                   'CONCERT',  '2027-04-17 20:00:00', 7,  17500, 17500,  69.90),
    (8,  'Hodinářova dcera',                      'THEATRE',  '2027-03-20 19:00:00', 8,   1100,  1100,  32.00),
    (9,  'Brno Basket Finals Night',              'SPORT',    '2027-05-15 18:30:00', 9,   7500,  7500,  19.00),
    (10, 'Lucerna Late Session',                  'CONCERT',  '2027-02-06 21:00:00', 10,  2500,  2500,  39.00),
    (11, 'Riverbank Folk Weekend',                'FESTIVAL', '2027-08-14 14:00:00', 11, 25000, 25000,  89.00),
    (12, 'Neon Ballet',                           'THEATRE',  '2027-04-03 19:30:00', 6,   2800,  2800,  41.00);
