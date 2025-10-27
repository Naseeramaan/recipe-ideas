import { useState, useEffect } from "react";

function App() {
  const [ingredient, setIngredient] = useState("");
  const [recipes, setRecipes] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [allIngredients, setAllIngredients] = useState([]); // 🆕 all ingredient list
  const [suggestions, setSuggestions] = useState([]);
  const [highlightIndex, setHighlightIndex] = useState(-1);

  useEffect(() => {
    const fetchIngredients = async () => {
      try {
        const res = await fetch(
          "https://www.themealdb.com/api/json/v1/1/list.php?i=list"
        );
        const data = await res.json();
        const ingredientNames = data.meals.map((m) =>
          m.strIngredient.toLowerCase()
        );
        setAllIngredients(ingredientNames);
      } catch (err) {
        console.error("Failed to load ingredients", err);
      }
    };
    fetchIngredients();
  }, []);

  const findClosestIngredient = (input) => {
    if (!input.trim()) return null;
    const lower = input.toLowerCase();

    // exact match first
    const exact = allIngredients.find((i) => i === lower);
    if (exact) return exact;

    // fallback: find partial match
    const partial = allIngredients.find((i) => i.includes(lower));
    return partial || null;
  };

  const fetchRecipes = async (
    skipCorrection = false,
    customIngredient = null
  ) => {
    let q = (customIngredient || ingredient).trim().toLowerCase();

    if (!q) {
      setError("Please enter an ingredient.");
      setRecipes([]);
      return;
    }

    setError("");
    setSuggestions([]);
    setHighlightIndex(-1);
    setLoading(true);

    try {
      const res = await fetch(
        `https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(
          q
        )}`
      );
      const data = await res.json();

      if (data.meals) {
        setRecipes(data.meals);
      } else {
        setRecipes([]);
        setError(`No recipes found for "${q}". Try another ingredient.`);
      }
    } catch {
      setError("Network error — please try again.");
      setRecipes([]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (suggestions.length === 0) {
      if (e.key === "Enter") {
        setSuggestions([]);
        fetchRecipes();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1
      );
    } else if (e.key === "Enter") {
      if (highlightIndex >= 0) {
        const selected = suggestions[highlightIndex];
        setIngredient(selected);
        setSuggestions([]);
        fetchRecipes(); // auto search
      } else {
        setSuggestions([]);
        fetchRecipes();
      }
    }
  };

  const fetchRecipeDetails = async (id) => {
    try {
      const response = await fetch(
        `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`
      );
      const data = await response.json();
      setSelectedRecipe(data.meals[0]);
    } catch {
      alert("Failed to load recipe details");
    }
  };

  return (
    <div className="min-h-screen bg-orange-50 flex flex-col items-center p-6">
      <h1 className="text-3xl font-bold text-orange-600 mb-4">
        🍳 Recipe Ideas
      </h1>

      <div className="flex gap-2 mb-6 w-full max-w-md">
        <div className="flex flex-col items-center w-full max-w-md relative mb-6">
          <div className="flex gap-2 w-full">
            <input
              type="text"
              placeholder="Enter an ingredient (e.g., chicken)"
              value={ingredient}
              onChange={(e) => {
                const value = e.target.value.toLowerCase();
                setIngredient(value);
                setHighlightIndex(-1);
                if (value.length > 1) {
                  const filtered = allIngredients
                    .filter((ing) => ing.startsWith(value))
                    .slice(0, 5); // limit to 5 suggestions
                  setSuggestions(filtered);
                } else {
                  setSuggestions([]);
                }
              }}
              onKeyDown={handleKey}
              className="flex-1 p-3 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
            <button
              onClick={fetchRecipes}
              className="px-4 py-3 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition"
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
          {/* 🧾 Suggestions dropdown */}
          {suggestions.length > 0 && (
            <ul className="bg-white border border-gray-200 rounded-xl shadow-md mt-[-1rem] mb-6 w-full max-w-md z-10">
              {suggestions.map((item, index) => (
                <li
                  key={item}
                  onClick={() => {
                    setIngredient(item);
                    setSuggestions([]);
                    fetchRecipes(true);
                  }}
                  className={`p-2 cursor-pointer capitalize ${
                    index === highlightIndex
                      ? "bg-orange-100 text-orange-700 font-medium"
                      : "hover:bg-orange-50 text-gray-700"
                  }`}
                >
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {error && <p className="text-red-500 mb-4">{error}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 w-full max-w-4xl">
        {recipes.map((meal) => (
          <div
            key={meal.idMeal}
            className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition"
          >
            <img
              src={meal.strMealThumb}
              alt={meal.strMeal}
              className="w-full h-48 object-cover"
            />
            <div className="p-4 flex flex-col gap-2">
              <h2 className="text-lg font-semibold text-gray-800">
                {meal.strMeal}
              </h2>
              <button
                onClick={() => fetchRecipeDetails(meal.idMeal)}
                className="bg-orange-500 text-white px-3 py-2 rounded-lg hover:bg-orange-600"
              >
                View Details
              </button>
            </div>
          </div>
        ))}
      </div>

      {selectedRecipe && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 relative overflow-y-auto max-h-[90vh]">
            <button
              className="absolute top-2 right-3 text-gray-500 hover:text-black text-2xl"
              onClick={() => setSelectedRecipe(null)}
            >
              ✕
            </button>

            <img
              src={selectedRecipe.strMealThumb}
              alt={selectedRecipe.strMeal}
              className="w-full h-56 object-cover rounded-lg mb-4"
            />

            <h2 className="text-2xl font-bold mb-2">
              {selectedRecipe.strMeal}
            </h2>
            <p className="text-gray-600 mb-2">
              <strong>Category:</strong> {selectedRecipe.strCategory}
            </p>
            <p className="text-gray-600 mb-4">
              <strong>Area:</strong> {selectedRecipe.strArea}
            </p>

            {/* 🧂 Ingredients */}
            <h3 className="text-lg font-semibold mt-4 mb-2">🧂 Ingredients</h3>
            <ul className="divide-y divide-gray-200 bg-orange-50 rounded-xl p-3 mb-4">
              {Array.from({ length: 20 }, (_, i) => i + 1)
                .map((i) => ({
                  ingredient: selectedRecipe[`strIngredient${i}`],
                  measure: selectedRecipe[`strMeasure${i}`],
                }))
                .filter(
                  (item) => item.ingredient && item.ingredient.trim() !== ""
                )
                .map((item, index) => (
                  <li
                    key={index}
                    className="py-1 text-gray-800 flex justify-between text-sm"
                  >
                    <span>{item.ingredient}</span>
                    <span className="text-gray-500">{item.measure}</span>
                  </li>
                ))}
            </ul>

            {/* Instructions */}
            <h3 className="text-lg font-semibold mt-4 mb-2">🧑‍🍳 Instructions</h3>
            <div className="text-gray-700 text-sm leading-relaxed mb-4 whitespace-pre-line max-h-64 overflow-y-auto pr-2">
              {selectedRecipe.strInstructions}
            </div>

            {selectedRecipe.strYoutube && (
              <a
                href={selectedRecipe.strYoutube}
                target="_blank"
                rel="noopener noreferrer"
                className="text-orange-500 hover:underline"
              >
                ▶ Watch on YouTube
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
