-- Medidas por lado (izquierda y derecha) y cuello.
-- Un valor nuevo de un enum no se puede usar en la misma transacción que lo crea: por eso
-- esta migración solo los agrega y la siguiente mueve los datos y estrena la unidad.
alter type measurement_t add value if not exists 'neck';
alter type measurement_t add value if not exists 'biceps_l';
alter type measurement_t add value if not exists 'biceps_r';
alter type measurement_t add value if not exists 'forearm_l';
alter type measurement_t add value if not exists 'forearm_r';
alter type measurement_t add value if not exists 'thigh_l';
alter type measurement_t add value if not exists 'thigh_r';
alter type measurement_t add value if not exists 'calf_l';
alter type measurement_t add value if not exists 'calf_r';
