
import { RouterProvider } from 'react-router-dom'
import { router } from './routes/Router'
import "@/styles/app.css"

function App() {
  return (
    <RouterProvider router={router}></RouterProvider>
  )
}

export default App
