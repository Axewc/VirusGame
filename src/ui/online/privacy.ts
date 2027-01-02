// The privacy notice of the online mode. It has to match what the server does: see supabase/migrations and docs/arquitectura.md.

/** Where to write about the data. Public on purpose: whoever maintains the project chose it for this. */
export const CONTACT = 'hola@bersama.dev';

export const UPDATED = '1 de enero de 2027';

export const NOTICE: readonly { readonly title: string; readonly text: readonly string[] }[] = [
  {
    title: 'Quién responde',
    text: ['Quien desarrolla este juego.', `Para cualquier cosa sobre tus datos, escribe a ${CONTACT}.`],
  },
  {
    title: 'Qué se guarda',
    text: [
      'Tu apodo, tus jugadas, si estás presente, si pides más tiempo y cuántas veces pides algo al servicio.',
      'Para frenar abusos, también se cuenta lo que llega de cada red, con una marca cifrada en lugar de tu dirección IP.',
      'Una identidad al azar, con tu dirección IP, qué navegador usas y cuándo entraste.',
      'No pedimos correo, nombre ni ubicación, y no hay anuncios ni analítica. El apodo lo escribes tú: no pongas tu nombre completo ni nada delicado.',
    ],
  },
  {
    title: 'Para qué',
    text: ['Para que la partida funcione, guardarte el lugar, que nadie juegue por ti y frenar abusos. Para nada más.'],
  },
  {
    title: 'Quién lo recibe',
    text: [
      'Las personas de tu sala ven tu apodo y si estás. No ven tu IP ni tu identidad.',
      'Supabase guarda las salas y Vercel publica el sitio. Los dos tratan datos en Estados Unidos, por encargo nuestro. También llevan registros técnicos con la dirección IP. No vendemos tus datos.',
    ],
  },
  {
    title: 'Cuánto tiempo',
    text: [
      'La sala, con apodos y jugadas: una hora después de terminar, o 24 horas sin uso. Los intentos y la cuenta de cada red: unos 80 minutos, como mucho. Los registros técnicos de las salas: un día.',
      'La identidad, con la IP y el navegador: cuando pasan 30 días y ya no la usas.',
      'Si el servicio está en pausa, lo vencido se borra cuando vuelve a funcionar.',
    ],
  },
  {
    title: 'Qué puedes hacer',
    text: [
      'Jugar contra la máquina: ahí la partida no sale de tu dispositivo.',
      'Salir de la sala: deja de estar ligada a tu identidad. Si la partida ya empezó, tu apodo queda en ella hasta que se borre.',
      'Borrar los datos del navegador quita la llave de tu dispositivo, pero no adelanta el borrado en el servidor.',
      `Pedir ver, corregir o borrar tus datos, oponerte a su uso o retirar tu permiso, en ${CONTACT}. Solo podemos reconocerte por tu apodo y el código de la sala, mientras la sala exista.`,
    ],
  },
  {
    title: 'Si esto cambia',
    text: ['Lo diremos aquí, con la nueva fecha, antes de que vuelvas a entrar a una sala.'],
  },
];
