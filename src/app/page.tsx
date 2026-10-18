import Greetings from "@/components/homepage/greetings"
import { Suspense } from "react"

const Homepage = async () => {

  return (
    <div>
      <Suspense fallback={<div>Loading...</div>}>
        <Greetings />
      </Suspense>
    </div>
  )
}

export default Homepage