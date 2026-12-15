// MenuHandlersBrowser.js — image browser, saved-list management, and list-picker handlers.
var MenuHandlersBrowser = {
  setup: function () {
    document.getElementById("buttonEditLists").addEventListener("click", MenuHandlersBrowser._onClickEditLists);
    document.getElementById("buttonExitListEditor").addEventListener("click", MenuHandlersBrowser._onExitListsEditor);
    document.getElementById("listsWrapper").style.setProperty("display", "none");

    document.getElementById("buttonEditBlacklist").addEventListener("click", ImageBrowser.editBlacklist);
    document.getElementById("buttonCreateNewList").addEventListener("click", ListManager.createNewList);
    document.getElementById("buttonDeleteSelectedList").addEventListener("click", ListManager.deleteList);
    document.getElementById("buttonEditSelectedList").addEventListener("click", ListManager.editList);
    document.getElementById("imageBrowser").style.setProperty("display", "none");
    document.getElementById("newListNameField").style.setProperty("display", "none");

    document.getElementById("buttonGridNextPage").addEventListener("click", ImageBrowser.nextPage);
    document.getElementById("buttonGridPrevPage").addEventListener("click", ImageBrowser.prevPage);
    document.getElementById("buttonExitGrid").addEventListener("click", ImageBrowser.hideImageGrid);
    document.getElementById("bigImageViewer").style.setProperty("display", "none");
    document
      .getElementById("browserListOfListsSelector")
      .addEventListener("change", ListManager.checkAddedBrowserLists);

    document.getElementById("buttonBigImagePrev").addEventListener("click", ImageBrowser.displayPrev);
    document.getElementById("buttonBigImageNext").addEventListener("click", ImageBrowser.displayNext);
    document.getElementById("buttonBigImageRemoveList").addEventListener("click", ImageBrowser.removeList);
    document.getElementById("buttonBigImageBlacklist").addEventListener("click", ImageBrowser.blacklist);
    document.getElementById("buttonBigImageExit").addEventListener("click", ImageBrowser.bigImageExit);

    document.getElementById("buttonImageAddToListGameText").addEventListener("click", ListManager.bookmarkImage);
    document.getElementById("buttonExportSelectedList").addEventListener("click", ListManager.exportList);
    document.getElementById("fileSelectorListImport").addEventListener("change", (event) => {
      ListManager.getFileData(event.target.files[0]);
    });
    document.getElementById("buttonImportNewList").addEventListener("click", ListManager.importList);
    document.getElementById("buttonImportNewList").setAttribute("disabled", "disabled");
    document.getElementById("buttonImportNewList").classList.add("disabled");

    document
      .getElementById("browserButtonImageAddToListNew")
      .addEventListener("click", MenuHandlersBrowser._onNewBrowserList);
    document
      .getElementById("buttonImageViewerViewE6")
      .addEventListener("click", MenuHandlersBrowser._onImageViewerViewE6);
    document
      .getElementById("buttonImageAddToListBrowserText")
      .addEventListener("click", MenuHandlersBrowser._onBrowserAddToList);
    document
      .getElementById("browserButtonExpandListSelectors")
      .addEventListener("click", MenuHandlersBrowser._onExpandBrowserSelectors);
    document.getElementById("browserButtonExpandListSelectors").style.setProperty("display", "none");
    document.getElementById("browserExtensionWrapper").style.setProperty("display", "none");

    document.getElementById("buttonImageAddToListGameText").style.setProperty("margin-right", "0px");
    document.getElementById("buttonImageAddToListGameText").style.setProperty("margin-left", "0px");

    document.getElementById("buttonLoadList").addEventListener("click", MenuHandlersBrowser._onClickLoadList);
  },

  _onClickEditLists: function () {
    document.getElementById("listsWrapper").style.removeProperty("display");
    document.getElementById("basicOptionsWrapper").style.setProperty("display", "none");
  },

  _onExitListsEditor: function () {
    document.getElementById("listsWrapper").style.setProperty("display", "none");
    document.getElementById("basicOptionsWrapper").style.removeProperty("display");
  },

  _onExpandBrowserSelectors: function () {
    if (State.newBrowserList) {
      document.getElementById("browserButtonImageAddToListNew").value = "New";
      document.getElementById("browserButtonExpandListSelectors").value = "<";
      document.getElementById("browserNewListNameField").value = "";
      document.getElementById("browserNewListNameField").style.setProperty("display", "none");

      if (document.getElementById("browserListOfListsSelector").classList.contains("containsCurrentImage")) {
        document.getElementById("buttonImageAddToListBrowserText").value = "Already in";
        document.getElementById("buttonImageAddToListBrowserText").setAttribute("disabled", "disabled");
        document.getElementById("buttonImageAddToListBrowserText").classList.add("disabled");
      } else {
        document.getElementById("buttonImageAddToListBrowserText").value = "Add to list";
        document.getElementById("buttonImageAddToListBrowserText").removeAttribute("disabled");
        document.getElementById("buttonImageAddToListBrowserText").classList.remove("disabled");
      }

      State.newBrowserList = !State.newBrowserList;
      return;
    }

    if (!State.expandedBrowser) {
      document.getElementById("browserButtonExpandListSelectors").style.removeProperty("display");
      document.getElementById("browserExtensionWrapper").style.setProperty("display", "flex");
    } else {
      document.getElementById("browserExtensionWrapper").style.setProperty("display", "none");
      document.getElementById("browserButtonExpandListSelectors").style.setProperty("display", "none");

      document.getElementById("buttonImageAddToListBrowserText").value = "Add to list";
      document.getElementById("buttonImageAddToListBrowserText").removeAttribute("disabled");
      document.getElementById("buttonImageAddToListBrowserText").classList.remove("disabled");
    }

    State.expandedBrowser = !State.expandedBrowser;
  },

  _onNewBrowserList: function () {
    if (!State.newBrowserList) {
      document.getElementById("buttonImageAddToListBrowserText").value = "Name list";
      document.getElementById("browserButtonImageAddToListNew").value = "y";
      document.getElementById("browserButtonExpandListSelectors").value = "n";
      document.getElementById("browserNewListNameField").focus();
      document.getElementById("browserNewListNameField").style.removeProperty("display");
    } else {
      let strListName = document.getElementById("browserNewListNameField").value;
      document.getElementById("browserNewListNameField").value = "";
      ListManager.initializeNewList(strListName);

      let buttonImageAddToListBrowserText = document.getElementById("buttonImageAddToListBrowserText");

      if (document.getElementById("browserListOfListsSelector").classList.contains("containsCurrentImage")) {
        buttonImageAddToListBrowserText.value = "Already in";
        buttonImageAddToListBrowserText.setAttribute("disabled", "disabled");
        buttonImageAddToListBrowserText.classList.add("disabled");
      } else {
        buttonImageAddToListBrowserText.value = "Add to list";
        buttonImageAddToListBrowserText.removeAttribute("disabled");
        buttonImageAddToListBrowserText.classList.remove("disabled");
      }

      document.getElementById("browserButtonImageAddToListNew").value = "New";
      document.getElementById("browserButtonExpandListSelectors").value = "<";

      localStorage.setItem("listsLedger", JSON.stringify(ListManager.lists));

      document.getElementById("browserNewListNameField").style.setProperty("display", "none");
    }

    State.newBrowserList = !State.newBrowserList;
  },

  _onBrowserAddToList: function () {
    if (!State.expandedBrowser) {
      let buttonImageAddToListBrowserText = document.getElementById("buttonImageAddToListBrowserText");

      if (document.getElementById("browserListOfListsSelector").classList.contains("containsCurrentImage")) {
        buttonImageAddToListBrowserText.value = "Already in";
        buttonImageAddToListBrowserText.setAttribute("disabled", "disabled");
        buttonImageAddToListBrowserText.classList.add("disabled");
      } else {
        buttonImageAddToListBrowserText.value = "Add to list";
        buttonImageAddToListBrowserText.removeAttribute("disabled");
        buttonImageAddToListBrowserText.classList.remove("disabled");
      }

      document.getElementById("browserButtonExpandListSelectors").style.removeProperty("display");
      document.getElementById("browserExtensionWrapper").style.setProperty("display", "flex");

      State.expandedBrowser = !State.expandedBrowser;
    } else {
      let srcElement = document.getElementById("bigImageSrcHolder");
      if (
        (State.imageBrowserCurrentList == null && State.imageBrowserListName == null) ||
        State.imageBrowserListName == "bookmarked"
      ) {
        ListManager.lists[document.getElementById("browserListOfListsSelector").value][srcElement.src] = {
          id: PictureSourceManager.arrImgIdByUrl[srcElement.src],
          url: srcElement.src,
        };
      } else {
        ListManager.lists[document.getElementById("browserListOfListsSelector").value][srcElement.src] = Object.assign(
          State.imageBrowserCurrentList == PictureSourceManager.blacklistedPictures
            ? PictureSourceManager.blacklistedPictures[srcElement.src]
            : ListManager.lists[State.imageBrowserListName][srcElement.src],
        );
      }

      document.getElementById("browserButtonExpandListSelectors").style.setProperty("display", "none");
      document.getElementById("browserExtensionWrapper").style.setProperty("display", "none");

      localStorage.setItem("listsLedger", JSON.stringify(ListManager.lists));

      State.expandedBrowser = !State.expandedBrowser;

      if (gameListPictures.lists[document.getElementById("browserListOfListsSelector").value]) {
        if (!gameListPictures[srcElement.src] >= 1) {
          gameListPictures[srcElement.src] = 1;
          document.getElementById("labelInputList").textContent =
            `Total Unique Pics: ${Object.keys(gameListPictures).length - 1}`;
        } else {
          ++gameListPictures[srcElement.src];
        }
      }

      ListManager.checkAddedBrowserLists();
    }
  },

  _onImageViewerViewE6: function () {
    ImageBrowser.openCurPicturePage();
  },

  _calcPicValue: function (listName, addOrSub) {
    let list = Object.keys(ListManager.lists[listName]);
    let origCount = Object.keys(gameListPictures).length;

    if (gameListPictures["lists"][listName] && addOrSub) {
      return false;
    }

    gameListPictures["lists"][listName] = !!addOrSub;

    if (addOrSub) {
      for (let i = 0; i < list.length; ++i) {
        if (!gameListPictures[list[i]]) {
          gameListPictures[list[i]] = 1;
        } else {
          ++gameListPictures[list[i]];
        }
      }
    } else {
      for (let i = 0; i < list.length; ++i) {
        if (gameListPictures[list[i]] == 1) {
          delete gameListPictures[list[i]];
        } else if (gameListPictures[list[i]]) {
          --gameListPictures[list[i]];
        }
      }
    }

    return [Object.keys(gameListPictures).length - origCount, Object.keys(gameListPictures).length - 1];
  },

  _onClickLoadList: function () {
    let strSelectedList = document.getElementById("picUseListSelector").value;

    let picValue = MenuHandlersBrowser._calcPicValue(strSelectedList, true);
    if (!picValue) return;

    document.getElementById("labelInputList").textContent = `Total Unique Pics: ${picValue[1]}`;

    let divList = document.createElement("div");
    divList.setAttribute("id", `divSelectedList${strSelectedList}`);
    document.getElementById("divSelectedLists").appendChild(divList);

    let labelList = document.createElement("label");
    labelList.classList.add("col-sm-4");
    labelList.classList.add("control-label");
    divList.appendChild(labelList);

    let divListInfo = document.createElement("div");
    divListInfo.classList.add("col-sm-8");
    divListInfo.style.setProperty("margin-top", "10px");
    divList.appendChild(divListInfo);

    let imgList = document.createElement("img");
    imgList.setAttribute("src", "files/assets/img/iconFolder.png");
    imgList.style.setProperty("vertical-align", "middle");
    imgList.style.setProperty("width", "20px");
    imgList.style.setProperty("height", "20px");
    divListInfo.appendChild(imgList);

    let labelListInfoText = document.createElement("label");
    labelListInfoText.textContent = `${strSelectedList} - Unique Pics: ${picValue[1]}`;
    labelListInfoText.style.setProperty("margin-left", "10px");
    labelListInfoText.style.setProperty("margin-right", "10px");
    divListInfo.appendChild(labelListInfoText);

    let buttonCancel = document.createElement("input");
    buttonCancel.setAttribute("listIndex", strSelectedList);
    buttonCancel.setAttribute("type", "image");
    buttonCancel.setAttribute("src", "files/assets/img/iconCancel.png");
    buttonCancel.style.setProperty("vertical-align", "middle");
    buttonCancel.style.setProperty("margin-top", "0px");
    buttonCancel.style.setProperty("width", "20px");
    buttonCancel.style.setProperty("height", "20px");
    divListInfo.appendChild(buttonCancel);

    buttonCancel.addEventListener("click", MenuHandlersBrowser._onListCancelClick);

    updateIndividualPicValues();
  },

  _onListCancelClick: function (event) {
    let strListTarget = event.target.getAttribute("listIndex");

    document.getElementById(`divSelectedList${strListTarget}`).remove();

    let picValue = MenuHandlersBrowser._calcPicValue(strListTarget, false);

    document.getElementById("labelInputList").textContent = `Total Unique Pics: ${picValue[1]}`;
    updateIndividualPicValues();
  },
};
