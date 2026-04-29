export default async function Page() {
  const data = await fetch("https://jsonplaceholder.typicode.com/posts?_limit=3", {
    next: { revalidate: 60 },
  });
  const posts = await data.json();

  return (
    <main className="min-h-screen p-8 max-w-4xl mx-auto">
    <section className="mainSection">
            Register Page.
    </section>
    </main>
  );
}
