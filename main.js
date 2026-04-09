//Books API — https://developer.nytimes.com/docs/books-product/1/routes/lists.json/get
// https://developers.google.com/books/docs/v1/reference/?apix=true#volume
// https://developers.google.com/books/docs/v1/using#PerformingSearch

// https://www.googleapis.com/books/v1/volumes?q=Ruthless%20American%20Marriage

let articleObjs = [];
let articleList = [];
let counter = 0;
let apikey = "dPxVkGTEZ2h4KpgLTnwr6TziqqeoQspR";

let table;
let tables = [];
let years = [
  2019,
  2018,
  2017,
  2016,
  2015,
  2014,
  2013,
  2012,
  2011,
  2009,
  2008,
  2007,
  2006,
];

let trends = {};
let trendsLength;
let csvs = [
  "2019.csv",
  "2018.csv",
  "2017.csv",
  "2016.csv",
  "2015.csv",
  "2014.csv",
  "2013.csv",
  "2012.csv",
  "2011.csv",
  "2009.csv",
  "2008.csv",
  "2007.csv",
  "2006.csv",
];

let keywordTable;
let books;
let booksWithDescriptions;
let nonFicPerYear = {};
let FicPerYear = {};

let twinTextWords = {};

// Helper: animated scroll for an element's scrollTop (replaces jQuery .animate())
const animateScrollTop = (element, target, duration) => {
  const start = element.scrollTop;
  const change = target - start;
  const startTime = performance.now();

  const animate = (currentTime) => {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased =
      progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
    element.scrollTop = start + change * eased;
    if (progress < 1) {
      requestAnimationFrame(animate);
    }
  };
  requestAnimationFrame(animate);
};

// Helper: fade out an element over a given duration in ms (replaces jQuery .fadeOut())
const fadeOut = (element, duration) => {
  element.style.transition = `opacity ${duration}ms`;
  element.style.opacity = "0";
  setTimeout(() => {
    element.style.display = "none";
    element.style.opacity = "";
    element.style.transition = "";
  }, duration);
};

function preload() {
  //load trend-keywords
  keywordTable = loadTable("trends/trend-keywords.csv", "csv");

  //load actual trends
  for (let i = 0; i < csvs.length; i++) {
    table = loadTable("trends/" + csvs[i], "csv", "header");
    tables.push(table);
  }

  // convert books into data
  fetch("books/books.json")
    .then((r) => r.json())
    .then((data) => {
      //NONFICTION
      for (year in years) {
        nonFicPerYear[years[year]] = data.nonfiction[years[year]].length;
        FicPerYear[years[year]] = data.fiction[years[year]].length;
      }
    });

  fetch("books/twinTextBooks.json")
    .then((r) => r.json())
    .then((books) => {
      for (book in books) {
        let bookTitle = books[book].title;
        let classifiers = books[book].classifiers;
        twinTextWords[bookTitle] = classifiers;
      }
      fetch("books/book-description.json")
        .then((r) => r.json())
        .then((data) => {
          booksWithDescriptions = data;
          matchTrendtoBooks();

          for (let i = booksWithDescriptions.length - 1; i >= 0; i--) {
            // for (let i = 0; i < booksWithDescriptions.length; i++) {
            if (booksWithDescriptions[i]) {
              let bookTitle = booksWithDescriptions[i].title;
              let bookType = booksWithDescriptions[i].type;
              let bookYear = booksWithDescriptions[i].year;
              getRandomInt(1, 5, 2, bookYear);
              createTiles(bookTitle, bookType, bookYear);
            }
          }

          for (year in years) {
            let firstYearElement = document.querySelector(
              `[data-bookyear='${years[year]}']`
            );
            firstYearElement.id = `${years[year]}`;
          }
          hideLoading();
        });
    });
}

const hideLoading = () => {
  document.querySelector(".loadingScreen").classList.add("hideLoading");

  setTimeout(() => {
    const el = document.querySelector(".loadingScreen");
    if (el) el.remove();
  }, 3000);
};

const getRandomInt = (min, max, target) => {
  min = Math.ceil(min);
  max = Math.floor(max);
  let randomNum = Math.floor(Math.random() * (max - min) + min);
  if (randomNum === target) {
    var card = document.createElement("div");
    card.classList.add("card-blank");
    document.querySelector(".grid").appendChild(card);
  }
};

let previousExpandedTitle;
let previousElement;
let previousDataBookName;

const createTiles = (bookNames, bookType, bookYear) => {
  let card = document.createElement("div");
  var content = document.createElement("div");
  content.classList.add("content");
  var title = document.createElement("p");
  let keywords = document.createElement("p");
  title.classList.add("bookTitle");
  title.textContent = bookNames;
  content.append(title);
  keywords.classList.add("keywords");
  let desiredWords = twinTextWords[bookNames].split(",", 5).join(", ");

  keywords.append(desiredWords);
  content.append(keywords);

  card.classList.add("card", "all", bookType);
  card.dataset.bookyear = bookYear;
  card.dataset.bookname = bookNames;

  //everything should go content
  card.appendChild(content);
  document.querySelector(".grid").appendChild(card);

  card.onclick = function (e) {
    let currentElement = e.composedPath()[0]; //clicked card
    let bkTitle = currentElement.dataset.bookname;
    let bkYear = currentElement.dataset.bookyear;

    //IF NO PREVIOUS CARD EXISTS (first click)
    if (!previousExpandedTitle) {
      let bkPos = searchForBookYear(bkYear);
      let searchNum = FicPerYear[bkYear] + nonFicPerYear[bkYear];
      let arrayPos = findBook(bkPos, searchNum, bkTitle);

      let bkDescription =
        booksWithDescriptions[arrayPos].description.replace(
          /^(.{300}[^\s]*).*/,
          "$1"
        ) + "...";

      let bkAuthor = booksWithDescriptions[arrayPos].author;
      //add category class
      let bkType = currentElement.classList.contains("nonfiction")
        ? "nonfiction"
        : "fiction";

      //all the expanded card content
      currentElement.classList.add("expand");
      let expandedCard = document.createElement("div");
      expandedCard.classList.add("expanded-card");
      expandedCard.dataset.bookname = bkTitle;
      var expandedYear = document.createElement("p");
      expandedYear.classList.add("expanded-bookYear", "inner");
      expandedYear.textContent = `${bkYear} • ${capitalizeFirstLetter(bkType)}`;
      var expandedTitle = document.createElement("h1");
      expandedTitle.classList.add("expanded-bookTitle", "inner");
      expandedTitle.textContent = bkTitle;
      var expandedAuthor = document.createElement("h2");
      expandedAuthor.classList.add("expanded-bookAuthor", "inner");
      expandedAuthor.textContent = bkAuthor;
      var expandedDescription = document.createElement("p");
      expandedDescription.classList.add("expanded-bookDescription", "inner");
      expandedDescription.textContent = bkDescription;

      expandedCard.appendChild(expandedYear);
      expandedCard.appendChild(expandedTitle);
      expandedCard.appendChild(expandedAuthor);
      expandedCard.appendChild(expandedDescription);

      let apiLink = `https://www.googleapis.com/books/v1/volumes?q='+${bkTitle}+${bkAuthor}`;
      fetch(apiLink)
        .then((r) => r.json())
        .then((data) => {
          url = data.items[0].volumeInfo.infoLink;

          console.log(data.items[0].volumeInfo);
          if (url.toLowerCase().indexOf("play.google") === -1) {
            expandedCard.insertAdjacentHTML(
              "beforeend",
              `<a target='blank' href=${url} class='expanded-bookURL inner'>Read More</a>`
            );
          }
        });

      //add card to screen
      previousExpandedTitle = bkTitle; //previous expandedCard
      previousElement = currentElement;
      currentElement.appendChild(expandedCard);
    }

    // //IF PREVIOUS CARD DOES EXIST
    else if (previousExpandedTitle) {
      //IF ANOTHER CARD IS CLICKED
      let URL = document.querySelector(".expanded-bookURL");
      //if books match
      if (typeof bkTitle !== "undefined") {
        if (previousExpandedTitle === bkTitle) {
          previousElement.classList.toggle("expand");
          let previousTitleElement =
            previousElement.querySelector(".bookTitle");
          previousTitleElement.classList.remove("hidden");
          const expandedCard = document.querySelector(".expanded-card");
          if (expandedCard) {
            expandedCard.style.display =
              expandedCard.style.display === "none" ? "" : "none";
          }
        } else if (previousExpandedTitle !== bkTitle) {
          if (e.composedPath()[0] === URL) {
            return;
          } else {
            // THE SHITTY HEAVY COMPUTATION
            let bkPos = searchForBookYear(bkYear);
            let searchNum = FicPerYear[bkYear] + nonFicPerYear[bkYear];
            let arrayPos = findBook(bkPos, searchNum, bkTitle);
            let bkDescription =
              booksWithDescriptions[arrayPos].description.replace(
                /^(.{300}[^\s]*).*/,
                "$1"
              ) + "...";
            let bkAuthor = booksWithDescriptions[arrayPos].author;
            let bkTitleElement = currentElement.querySelector(".bookTitle");

            document
              .querySelectorAll(".hidden")
              .forEach((el) => el.classList.toggle("hidden"));

            bkTitleElement.classList.add("hidden");
            previousElement.classList.remove("expand");
            document
              .querySelectorAll(".expanded-card")
              .forEach((el) => el.remove());
            //add category class
            let bkType = currentElement.classList.contains("nonfiction")
              ? "nonfiction"
              : "fiction";
            //create expanded card
            currentElement.classList.add("expand");
            let expandedCard = document.createElement("div");
            expandedCard.classList.add("expanded-card");
            expandedCard.dataset.bookname = bkTitle;
            //Create all elements
            var expandedYear = document.createElement("p");
            expandedYear.classList.add("expanded-bookYear", "inner");

            expandedYear.textContent = `${bkYear} • ${capitalizeFirstLetter(bkType)}`;
            var expandedTitle = document.createElement("h1");
            expandedTitle.classList.add("expanded-bookTitle", "inner");
            expandedTitle.textContent = bkTitle;
            var expandedAuthor = document.createElement("h2");
            expandedAuthor.classList.add("expanded-bookAuthor", "inner");
            expandedAuthor.textContent = bkAuthor;
            var expandedDescription = document.createElement("p");
            expandedDescription.classList.add(
              "expanded-bookDescription",
              "inner"
            );
            expandedDescription.textContent = bkDescription;

            expandedCard.appendChild(expandedYear);
            expandedCard.appendChild(expandedTitle);
            expandedCard.appendChild(expandedAuthor);
            expandedCard.appendChild(expandedDescription);

            let apiLink = `https://www.googleapis.com/books/v1/volumes?q='+${bkTitle}+${bkAuthor}`;
            fetch(apiLink)
              .then((r) => r.json())
              .then((data) => {
                url = data.items[0].volumeInfo.infoLink;
                console.log(data.items[0].volumeInfo);
                if (url.toLowerCase().indexOf("play.google") === -1) {
                  expandedCard.insertAdjacentHTML(
                    "beforeend",
                    `<a target='blank' href=${url} class='expanded-bookURL inner'>Read More</a>`
                  );
                }
              });
            //add card to screen
            previousExpandedTitle = bkTitle; //previous expandedCard
            previousElement = currentElement;
            currentElement.appendChild(expandedCard);
          }
        }
      }
    }
  };
};

const findBook = (bkPos, searchNum, bkTitle) => {
  //search up
  let found = false;
  for (i = bkPos; i < bkPos + searchNum; i++) {
    if (typeof booksWithDescriptions[i] !== "undefined") {
      if (booksWithDescriptions[i].title.includes(bkTitle)) {
        return i;
      }
    }
  }

  for (i = bkPos; i > bkPos - searchNum; i--) {
    if (typeof booksWithDescriptions[i] !== "undefined") {
      if (booksWithDescriptions[i].title.includes(bkTitle)) {
        return i;
      }
    }
  }
};

const searchForBookYear = (bkYear) => {
  let firstIndex = 0,
    lastIndex = booksWithDescriptions.length - 1,
    middleIndex = Math.floor((lastIndex + firstIndex) / 2);

  //get book year
  while (
    booksWithDescriptions[middleIndex].year != bkYear &&
    firstIndex < lastIndex
  ) {
    if (bkYear < booksWithDescriptions[middleIndex].year) {
      lastIndex = middleIndex - 1;
    } else if (bkYear > booksWithDescriptions[middleIndex].year) {
      firstIndex = middleIndex + 1;
    }
    middleIndex = Math.floor((lastIndex + firstIndex) / 2);
  }

  return booksWithDescriptions[middleIndex].year != bkYear ? -1 : middleIndex;
};

const wait = (amount = 0) =>
  new Promise((resolve) => setTimeout(resolve, amount));

let trendToKeywords = {};
function setup() {
  for (let r = 0; r < keywordTable.getRowCount(); r++) {
    let key = keywordTable.getString(r, 0);
    let value = keywordTable.getString(r, 1).split(",");
    trendToKeywords[key] = value;
  }
  csvToDict();

  const trendList = document.querySelector(".trendList");
  trendList.insertAdjacentHTML("beforeend", "<br><br/>");
  for (let i = Object.keys(trends).length - 1; i >= 0; i--) {
    trends[Object.keys(trends)[i]].render();
  }
  trendList.insertAdjacentHTML("beforeend", "<br><br/>");
  trendList.insertAdjacentHTML("beforeend", "<br><br/>");
}

//convert bookData into CSV
let bookData = [];
const downloadBookData = async () => {
  // UNCOMMENT IF NEEDING TO UPDATE BOOK DATA
  for (csv in csvs) {
    let year = csvs[csv].substr(0, csvs[csv].indexOf("."));
    // for (let i = 0; i < 2; i++) {
    for (let i = 0; i < books.nonfiction[year].length; i++) {
      let bookName = books.nonfiction[year][i];
      const data = await fetch(
        "https://www.googleapis.com/books/v1/volumes?q=" + bookName
      ).then((r) => r.json());
      let thumbnailContent = data.items[0].volumeInfo.imageLinks.thumbnail;
      let titleContent = data.items[0].volumeInfo.title;
      let descriptionContent = data.items[0].volumeInfo.description;
      let authorContent = data.items[0].volumeInfo.authors[0];
      let bookInfo = {
        author: authorContent,
        year: year,
        genre: "nonfiction",
        title: titleContent,
        description: descriptionContent,
        thumbnail: thumbnailContent,
      };
      bookData.push(bookInfo);
      await wait(800);
    }
    for (let i = 0; i < books.fiction[year].length; i++) {
      let bookName = books.fiction[year][i];
      const data = await fetch(
        "https://www.googleapis.com/books/v1/volumes?q=" + bookName
      ).then((r) => r.json());
      let thumbnailContent = data.items[0].volumeInfo.imageLinks.thumbnail;
      let titleContent = data.items[0].volumeInfo.title;
      let descriptionContent = data.items[0].volumeInfo.description;
      let authorContent = data.items[0].volumeInfo.authors[0];
      let bookInfo = {
        author: authorContent,
        year: year,
        genre: "fiction",
        title: titleContent,
        description: descriptionContent,
        thumbnail: thumbnailContent,
      };
      bookData.push(bookInfo);
      await wait(800);
    }
  }
  let CSVBookData = Papa.unparse(bookData);
  var exportedFilename = "OrganizedBookData.csv";
  var blob = new Blob([CSVBookData], { type: "text/csv;charset=utf-8;" });
  if (navigator.msSaveBlob) {
    // IE 10+
    navigator.msSaveBlob(blob, exportedFilename);
  } else {
    var link = document.createElement("a");
    if (link.download !== undefined) {
      // feature detection
      // Browsers that support HTML5 download attribute
      var url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", exportedFilename);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }
};

document.addEventListener("DOMContentLoaded", function (event) {
  document.querySelector(".trendList").addEventListener("scroll", function () {
    filterBooks();
  });
});

const scrollToYear = (e) => {
  let allBooks = document.querySelectorAll(".card");
  allBooks.forEach((el) => el.classList.remove("hide"));
  document
    .querySelectorAll(".clickedTrend")
    .forEach((el) => el.classList.remove("clickedTrend"));
  let year = e.dataset.year;
  let desiredElement = document.getElementById(year);
  const bookList = document.querySelector(".bookList");
  const elementTop =
    desiredElement.getBoundingClientRect().top -
    bookList.getBoundingClientRect().top;
  animateScrollTop(bookList, bookList.scrollTop + elementTop - 50, 1000);
};

let yearDisplayed = 2006;
let previousDisplayed = [];
let count;

const filterBooks = () => {
  let years = document.getElementsByClassName("year");
  let yearPos;

  for (year in years) {
    let yearString = years[year].textContent;
    let desiredYearElement = document.querySelector(
      `h1[data-year="${yearString}"]`
    );

    if (desiredYearElement) {
      yearPos = desiredYearElement.getBoundingClientRect().top;
      if (yearPos < 120 + 60 && yearPos > 90 + 60 && yearPos) {
        yearDisplayed = yearString;
      }
    }
  }

  if (previousDisplayed[previousDisplayed.length - 1] !== yearDisplayed) {
    previousDisplayed.push(yearDisplayed);
    let desiredElement = document.getElementById(yearDisplayed);
    let allBooks = document.querySelectorAll(".card");
    allBooks.forEach((el) => el.classList.remove("hide"));
    const bookList = document.querySelector(".bookList");
    const elementTop =
      desiredElement.getBoundingClientRect().top -
      bookList.getBoundingClientRect().top;
    animateScrollTop(bookList, bookList.scrollTop + elementTop - 50, 1000);
  }
};

function csvToDict() {
  for (let h = 0; h < tables.length; h++) {
    table = tables[h];
    let cols = table.findRow().table.columns;
    let dict = new Map(); //https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map

    for (let i = 0; i < cols.length; i++) {
      let trendNameArr = table.getColumn(cols[i]);
      let trendArr = [];
      for (let j = 0; j < trendNameArr.length; j++) {
        trendName = trendNameArr[j];
        let trendObj = { name: trendName, val: "null" };
        if (trendName in trendToKeywords) {
          trendObj.val = trendToKeywords[trendName];
        }
        trendArr.push(trendObj);
      }
      dict.set(cols[i], trendArr);
    }
    trends[years[h]] = new TrendYear(years[h], dict);
  }
}

function getVals(d, s) {
  let temp = [];
  for (let [key, value] of d) {
    if (key.includes(s)) temp.push(value);
  }
  return temp;
}

class TrendYear {
  constructor(y, d) {
    this.id = y;
    this.vals = d;
  }
  render() {
    let year = this.id;
    const trendList = document.querySelector(".trendList");
    trendList.insertAdjacentHTML(
      "beforeend",
      "<h1 class='year' onclick=scrollToYear(this) data-year=" +
        year +
        ">" +
        year +
        "</h1>"
    );
    for (let key of this.vals) {
      let trendContainer = document.createElement("div");
      trendContainer.classList.add("trendContainer");
      trendContainer.insertAdjacentHTML(
        "beforeend",
        "<h3 class='trendItem trendCategory'>" + key[0] + "</h3>"
      );
      for (let value in key[1]) {
        //actual bookname
        let trendName = key[1][value].name;
        let trendElement = document.createElement("p");

        trendElement.classList.add("trendItem", "trend");
        trendElement.dataset.trendname = trendName;
        trendElement.dataset.trendyear = year;
        trendElement.textContent = trendName;
        trendElement.addEventListener("click", showBooks);
        trendContainer.appendChild(trendElement);
      }
      trendList.appendChild(trendContainer);
    }
  }
}

//FILTER BOOK
//https://www.w3schools.com/howto/howto_js_filter_elements.asp

function filterSelection(c) {
  let bookType = c.dataset.type;
  let allBooks = document.querySelectorAll(".card");
  c.classList.toggle("active");

  for (let i = 0; i < allBooks.length; i++) {
    if (typeof allBooks[i] === "object") {
      if (!allBooks[i].classList.contains(bookType)) {
        allBooks[i].classList.toggle("navFilterHide");
      }
    }
  }

  let bookNum = document.querySelectorAll(`.${bookType}.card`).length;

  //MODAL CODE
  let modal = document.getElementById("myModal");
  window.onclick = function (event) {
    if (event.target == modal) {
      modal.style.display = "none";
    }
  };

  if (c.classList.contains("active")) {
    modal.querySelector("p").textContent = `${bookNum} ${bookType} books shown`;
  } else {
    modal.querySelector("p").textContent = `${bookNum} ${bookType} books hidden`;
  }
  modal.style.display = "block";
  setTimeout(() => {
    fadeOut(modal, 200);
  }, 3000);
}

//create script that creates Matches.json file

let matched = {};
const matchTrendtoBooks = () => {
  //go through every trend
  let trendsLength = Object.keys(trendToKeywords).length;
  for (let i = 0; i < trendsLength; i++) {
    let individualTrend = Object.keys(trendToKeywords)[i];
    matched[individualTrend] = [];
    let trendWords = trendToKeywords[individualTrend];
    //search for each word in trendWords in every single book description
    for (words in trendWords) {
      //word needing to be searched
      let searchedWord = trendWords[words];
      for (book in booksWithDescriptions) {
        // every individual book description
        let individualDescription = booksWithDescriptions[book].description;
        if (individualDescription.includes(searchedWord)) {
          matched[individualTrend].push(booksWithDescriptions[book].title);
        }
      }
    }
  }
};

let previousDiv;
const showBooks = (e) => {
  //start fresh
  document
    .querySelectorAll(".clickedTrend")
    .forEach((el) => el.classList.remove("clickedTrend"));

  // add active state to just clicked element
  let selectedTrend = e.composedPath()[0];
  selectedTrend.classList.add("clickedTrend");

  //show all hidden elements
  let allBooks = document.querySelectorAll(".card");
  allBooks.forEach((el) => el.classList.remove("hide"));

  //get trendname of selectedTrend
  let trendName = selectedTrend.dataset.trendname;

  let relatedBooks = matched[trendName];
  let trendYear = selectedTrend.dataset.trendyear;
  let desiredBookList = [];

  if (previousDiv === selectedTrend) {
    document
      .querySelectorAll(".hide")
      .forEach((el) => el.classList.toggle("hide"));
    selectedTrend.classList.toggle("clickedTrend");
    previousDiv = "";
  } else {
    for (book in relatedBooks) {
      let desiredBook = document.querySelector(
        `div[data-bookname="${relatedBooks[book]}"][data-bookyear="${trendYear}"]`
      );

      if (typeof desiredBook !== "undefined") {
        desiredBookList.push(desiredBook);
      }
    }

    //go through very book
    for (let i = 0; i < allBooks.length; i++) {
      if (typeof allBooks[i] === "object") {
        // go through every positive book and chec if allBooks[i] matches
        let found = false;
        for (book in desiredBookList) {
          if (allBooks[i] === desiredBookList[book]) {
            found = true;
            break;
          }
        }
        if (!found) {
          allBooks[i].classList.add("hide");
        }
      }
    }
    let desiredElement = document.querySelector(".card:not(.hide)");
    console.log(allBooks);

    const bookList = document.querySelector(".bookList");
    const elementTop =
      desiredElement.getBoundingClientRect().top -
      bookList.getBoundingClientRect().top;
    animateScrollTop(bookList, bookList.scrollTop + elementTop - 50, 1000);

    //MODAL CODE

    let modal = document.getElementById("myModal");
    window.onclick = function (event) {
      if (event.target == modal) {
        modal.style.display = "none";
      }
    };
    if (desiredBookList.length > 1) {
      modal.querySelector(
        "p"
      ).textContent = `${desiredBookList.length} Related Books`;
    } else {
      modal.querySelector(
        "p"
      ).textContent = `${desiredBookList.length} Related Book`;
    }
    modal.style.display = "block";
    setTimeout(() => {
      fadeOut(modal, 200);
    }, 3000);
    previousDiv = selectedTrend;
  }
};

const openAbout = () => {
  // Get the modal
  let modal = document.getElementById("aboutModal");

  window.onclick = function (event) {
    if (event.target == modal) {
      modal.style.display = "none";
    }
  };
  modal.style.display = "block";
};

const toTop = () => {
  let desiredElement = document.getElementById("2019");
  const bookList = document.querySelector(".bookList");
  const elementTop =
    desiredElement.getBoundingClientRect().top -
    bookList.getBoundingClientRect().top;
  animateScrollTop(bookList, bookList.scrollTop + elementTop - 50, 1000);
};

function capitalizeFirstLetter(string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}
