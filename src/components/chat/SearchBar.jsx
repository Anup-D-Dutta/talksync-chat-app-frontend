import SearchInput from "../common/SearchInput";

const SearchBar = ({ value = "", onChange = () => { } }) => (
    <div className="px-4 pb-3">
        <SearchInput value={value} onChange={onChange} placeholder="Search chats" />
    </div>
);

export default SearchBar;
