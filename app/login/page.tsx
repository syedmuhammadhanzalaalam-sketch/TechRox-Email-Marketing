import LoginForm from "@/components/LoginForm";

export default function Login({ searchParams }: { searchParams: { e?: string } }) {
  return <LoginForm error={!!searchParams.e} />;
}