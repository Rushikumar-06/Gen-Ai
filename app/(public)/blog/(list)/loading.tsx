import { CardBones, IntroBones, Loading } from "@/components/skeleton";

export default function ArticlesLoading() {
  return (
    <Loading>
      <IntroBones tabs={5} />
      <CardBones />
    </Loading>
  );
}
