import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const Success = () => {
  const [searchParams] = useSearchParams();
  const host = searchParams.get("host");

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle className="flex items-center justify-center text-2xl">
            <span className="text-3xl mr-2">✅</span>
            Connection Successful
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-6">
            Successfully connected to <span className="font-semibold text-foreground">{host}</span>.
          </p>
          <Button asChild className="w-full">
            <Link to="/">Back to Login</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default Success;