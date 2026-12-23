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
  href: string;
}

export interface CurrentUser {
  name: string;
  role: string;
  initial: string;
}

export interface Room {
  name: string;
  shortName: string;
  children: number;
  dateLabel: string;
}

export interface Invitation {
  childName: string;
  initial: string;
  roomName: string;
}

export type AvatarTone = "sky" | "rose" | "mint" | "sun" | "lilac";

export type ParentStatus = "active" | "pending";

export interface LinkedParent {
  id: string;
  name: string;
  initial: string;
  relation: string;
  status: ParentStatus;
  avatarTone: AvatarTone;
}

export interface Child {
  id: string;
  name: string;
  initial: string;
  age: number;
  avatarTone: AvatarTone;
  allergies: string[];
  birthDateLabel: string;
  joinedLabel: string;
  allergyNote?: string;
  parents: LinkedParent[];
}

export const children: Child[] = [
  {
    id: "mateo-fernandez",
    name: "Mateo Fernández",
    initial: "M",
    age: 3,
    avatarTone: "sky",
    allergies: ["MANÍ"],
    birthDateLabel: "12 mar 2022",
    joinedLabel: "feb 2025",
    allergyNote:
      "Alergia al maní. Evitar frutos secos. Lleva inhalador en la mochila.",
    parents: [
      {
        id: "lucia-fernandez",
        name: "Lucía Fernández",
        initial: "L",
        relation: "Mamá",
        status: "active",
        avatarTone: "lilac",
      },
      {
        id: "diego-fernandez",
        name: "Diego Fernández",
        initial: "D",
        relation: "Papá",
        status: "pending",
        avatarTone: "sky",
      },
    ],
  },
  {
    id: "sofia-mendez",
    name: "Sofía Méndez",
    initial: "S",
    age: 2,
    avatarTone: "rose",
    allergies: [],
    birthDateLabel: "8 jul 2023",
    joinedLabel: "mar 2025",
    parents: [
      {
        id: "camila-mendez",
        name: "Camila Méndez",
        initial: "C",
        relation: "Mamá",
        status: "active",
        avatarTone: "mint",
      },
    ],
  },
  {
    id: "benjamin-ruiz",
    name: "Benjamín Ruiz",
    initial: "B",
    age: 3,
    avatarTone: "mint",
    allergies: [],
    birthDateLabel: "21 ene 2022",
    joinedLabel: "ene 2025",
    parents: [
      {
        id: "javier-ruiz",
        name: "Javier Ruiz",
        initial: "J",
        relation: "Papá",
        status: "active",
        avatarTone: "sun",
      },
      {
        id: "paula-herrera",
        name: "Paula Herrera",
        initial: "P",
        relation: "Mamá",
        status: "active",
        avatarTone: "rose",
      },
    ],
  },
  {
    id: "valentina-soto",
    name: "Valentina Soto",
    initial: "V",
    age: 2,
    avatarTone: "sun",
    allergies: [],
    birthDateLabel: "3 nov 2023",
    joinedLabel: "abr 2025",
    parents: [],
  },
  {
    id: "tomas-diaz",
    name: "Tomás Díaz",
    initial: "T",
    age: 3,
    avatarTone: "lilac",
    allergies: ["LACTOSA"],
    birthDateLabel: "17 nov 2022",
    joinedLabel: "feb 2025",
    allergyNote:
      "Intolerancia a la lactosa. Evitar lácteos; en la merienda toma bebida vegetal.",
    parents: [
      {
        id: "andres-diaz",
        name: "Andrés Díaz",
        initial: "A",
        relation: "Papá",
        status: "active",
        avatarTone: "mint",
      },
    ],
  },
  {
    id: "emma-castro",
    name: "Emma Castro",
    initial: "E",
    age: 2,
    avatarTone: "rose",
    allergies: [],
    birthDateLabel: "5 may 2023",
    joinedLabel: "may 2025",
    parents: [
      {
        id: "valeria-castro",
        name: "Valeria Castro",
        initial: "V",
        relation: "Mamá",
        status: "active",
        avatarTone: "lilac",
      },
    ],
  },
  {
    id: "lucas-romero",
    name: "Lucas Romero",
    initial: "L",
    age: 3,
    avatarTone: "sky",
    allergies: [],
    birthDateLabel: "30 sep 2022",
    joinedLabel: "ene 2025",
    parents: [
      {
        id: "martin-romero",
        name: "Martín Romero",
        initial: "M",
        relation: "Papá",
        status: "active",
        avatarTone: "sun",
      },
    ],
  },
  {
    id: "olivia-vega",
    name: "Olivia Vega",
    initial: "O",
    age: 2,
    avatarTone: "mint",
    allergies: [],
    birthDateLabel: "14 feb 2024",
    joinedLabel: "jun 2025",
    parents: [
      {
        id: "natalia-vega",
        name: "Natalia Vega",
        initial: "N",
        relation: "Mamá",
        status: "active",
        avatarTone: "rose",
      },
    ],
  },
];

export const room: Room = {
  name: "Sala Soles",
  shortName: "Soles",
  children: children.length,
  dateLabel: "martes 17 jun",
};

export const invitation: Invitation = {
  childName: "Mateo",
  initial: "M",
  roomName: "Sala Soles",
};

export const currentUser: CurrentUser = {
  name: "Caro Giménez",
  role: "Maestra · Soles",
  initial: "C",
};

export const navItems: NavItem[] = [
  { label: "Feed", href: "/" },
  { label: "Niños", href: "/kids" },
  { label: "Avisos", href: "#" },
  { label: "Mi cuenta", href: "#" },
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
