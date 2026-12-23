export type PostKind = "achievement" | "activity" | "announcement";

export interface Post {
  id: string;
  kind: PostKind;
  author: string;
  initial: string;
  time: string;
  audience: string;
  body: string;
  likes: number;
  comments: number;
  photoLabel?: string;
}

export interface NavItem {
  label: string;
  active: boolean;
}

export interface CurrentUser {
  name: string;
  role: string;
  initial: string;
}

export interface Room {
  name: string;
  children: number;
  dateLabel: string;
}

export const room: Room = {
  name: "Sala Soles",
  children: 12,
  dateLabel: "martes 17 jun",
};

export const currentUser: CurrentUser = {
  name: "Caro Giménez",
  role: "Maestra · Soles",
  initial: "C",
};

export const navItems: NavItem[] = [
  { label: "Feed", active: true },
  { label: "Niños", active: false },
  { label: "Avisos", active: false },
  { label: "Mi cuenta", active: false },
];

export const mockPosts: Post[] = [
  {
    id: "post-1",
    kind: "achievement",
    author: "Mateo",
    initial: "M",
    time: "14:20",
    audience: "familia de Mateo",
    body: "¡Usó el orinal solito por primera vez! Estaba feliz de contárselo a todos. Un gran paso.",
    likes: 3,
    comments: 1,
  },
  {
    id: "post-2",
    kind: "activity",
    author: "Mateo",
    initial: "M",
    time: "09:40",
    audience: "familia de Mateo",
    body: "Pintamos con témperas esta mañana. Mateo eligió el azul para todo y se concentró un montón mezclando colores.",
    likes: 5,
    comments: 2,
    photoLabel: "Foto · pintando con témperas",
  },
  {
    id: "post-3",
    kind: "announcement",
    author: "Anuncio general",
    initial: "A",
    time: "07:50",
    audience: "toda la sala",
    body: "El viernes salimos al parque por la mañana. Recuerden mandar gorra y una botellita de agua.",
    likes: 8,
    comments: 0,
  },
];
