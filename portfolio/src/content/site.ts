export const site = {
  name: "Fillipi Pereira",
  city: "Oslo",
  email: "vpfillipi@gmail.com",
  timeZone: "Europe/Oslo",
  url: (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, ""),

  social: [
    { name: "LinkedIn", url: "https://www.linkedin.com/in/pfillipi" },
    { name: "GitHub", url: "https://github.com/pfillipi" },
    { name: "YouTube", url: "https://www.youtube.com/@vonweizsacker" },
    { name: "Instagram", url: "https://instagram.com/vpfillipi" },
    { name: "X", url: "https://x.com/vpfillipi" },
    { name: "Stack Overflow", url: "https://stackoverflow.com/users/14904318" },
    { name: "CodePen", url: "https://codepen.io/fillipi" },
  ],
};
